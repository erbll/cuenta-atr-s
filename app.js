const timeInput = document.getElementById("targetTime");
const taskInput = document.getElementById("taskName");
const startButton = document.getElementById("startButton");
const resetButton = document.getElementById("resetButton");
const statusEl = document.getElementById("status");
const hoursEl = document.getElementById("hours");
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");
const card = document.querySelector(".card");

let targetTimestamp = null;
let timer = null;

function pad(value) {
  return String(value).padStart(2, "0");
}

function setDisplay(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  hoursEl.textContent = pad(hours);
  minutesEl.textContent = pad(minutes);
  secondsEl.textContent = pad(seconds);
}

function buildTargetTimestamp(timeValue) {
  const [hour, minute] = timeValue.split(":").map(Number);
  const now = new Date();
  const target = new Date();

  target.setHours(hour, minute, 0, 0);

  // Si la hora ya ha pasado hoy, la cuenta será para mañana.
  if (target <= now) {
    target.setDate(target.getDate() + 1);
  }

  return target.getTime();
}

function finishCountdown() {
  clearInterval(timer);
  timer = null;
  setDisplay(0);
  card.classList.add("finished");

  const task = taskInput.value.trim();
  statusEl.textContent = task ? `¡Es la hora de ${task}!` : "¡Ha llegado la hora!";

  if ("vibrate" in navigator) {
    navigator.vibrate([300, 150, 300, 150, 500]);
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    gain.gain.setValueAtTime(0.18, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 1.2);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 1.2);
  } catch (_) {}

  localStorage.removeItem("countdownTarget");
  localStorage.removeItem("countdownTask");
}

function updateCountdown() {
  if (!targetTimestamp) return;

  const remainingMs = targetTimestamp - Date.now();
  if (remainingMs <= 0) {
    finishCountdown();
    return;
  }

  const totalSeconds = Math.ceil(remainingMs / 1000);
  setDisplay(totalSeconds);

  const target = new Date(targetTimestamp);
  const task = taskInput.value.trim();
  const formattedTime = target.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit"
  });

  statusEl.textContent = task
    ? `${task} · ${formattedTime}`
    : `Hora objetivo: ${formattedTime}`;
}

function startCountdown() {
  if (!timeInput.value) {
    statusEl.textContent = "Primero debes elegir una hora.";
    timeInput.focus();
    return;
  }

  targetTimestamp = buildTargetTimestamp(timeInput.value);
  card.classList.remove("finished");
  resetButton.hidden = false;
  startButton.textContent = "Actualizar cuenta atrás";

  localStorage.setItem("countdownTarget", String(targetTimestamp));
  localStorage.setItem("countdownTask", taskInput.value.trim());

  clearInterval(timer);
  updateCountdown();
  timer = setInterval(updateCountdown, 250);
}

function resetCountdown() {
  clearInterval(timer);
  timer = null;
  targetTimestamp = null;
  setDisplay(0);
  statusEl.textContent = "Selecciona una hora para comenzar";
  resetButton.hidden = true;
  startButton.textContent = "Iniciar cuenta atrás";
  card.classList.remove("finished");
  localStorage.removeItem("countdownTarget");
  localStorage.removeItem("countdownTask");
}

startButton.addEventListener("click", startCountdown);
resetButton.addEventListener("click", resetCountdown);

const savedTarget = Number(localStorage.getItem("countdownTarget"));
const savedTask = localStorage.getItem("countdownTask") || "";

if (savedTarget && savedTarget > Date.now()) {
  targetTimestamp = savedTarget;
  taskInput.value = savedTask;

  const savedDate = new Date(savedTarget);
  timeInput.value = `${pad(savedDate.getHours())}:${pad(savedDate.getMinutes())}`;

  resetButton.hidden = false;
  startButton.textContent = "Actualizar cuenta atrás";
  updateCountdown();
  timer = setInterval(updateCountdown, 250);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}
