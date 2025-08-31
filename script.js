document.addEventListener("DOMContentLoaded", function () {
  const cake = document.querySelector(".cake");
  const candleCountDisplay = document.getElementById("candleCount");
  const bannerInput = document.getElementById("bannerInput");
  const row1 = document.getElementById("row1");
  const row2 = document.getElementById("row2");

  let candles = [];
  let audioContext;
  let analyser;
  let dataArray;

  // detection params
  let graceUntil = 0; // ignore noise until this time (ms)
  let threshold = 55; // loudness threshold
  let blowTimer = null;

  // ----------------- colorful flags setup -----------------
  const PALETTE = [
    "#e63946", "#f3722c", "#f9c74f", "#90be6d",
    "#43aa8b", "#4d96ff", "#6c5ce7", "#b5179e",
    "#ff6bcb", "#00c2ff", "#ff8fab", "#7bdff2"
  ];

  // dynamic CSS so each flag's notch (::after) matches its body color
  const styleEl = document.createElement("style");
  document.head.appendChild(styleEl);
  const addedColors = new Set();
  function ensureNotchRule(hex) {
    if (addedColors.has(hex)) return;
    styleEl.sheet.insertRule(
      `.flag[data-color="${hex}"]::after{ border-top-color: ${hex} !important; }`,
      styleEl.sheet.cssRules.length
    );
    addedColors.add(hex);
  }

  function pickDifferent(prev) {
    const choices = PALETTE.filter(c => c !== prev);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  // ---------- Pennant banner ----------
  function makeRow(container, str) {
    container.innerHTML = "";
    let prevColor = null;

    [...str].forEach((ch) => {
      if (ch === " ") {
        const spacer = document.createElement("div");
        spacer.className = "flag-space";
        container.appendChild(spacer);
        return;
      }

      const flag = document.createElement("div");
      flag.className = "flag";
      flag.textContent = ch.toUpperCase();

      const color = pickDifferent(prevColor);
      prevColor = color;

      flag.style.backgroundColor = color;
      flag.style.borderColor = "#ffffff";
      flag.style.color = "#ffffff";
      flag.dataset.color = color;
      ensureNotchRule(color);

      container.appendChild(flag);
    });
  }

  function renderFlags(text) {
    const t = (text && text.trim()) ? text.trim().toUpperCase() : "";
    const words = t.split(/\s+/).filter(Boolean);

    let topText = "";
    let bottomText = "";

    if (words.length > 1) {
      topText = words[0];
      bottomText = words.slice(1).join(" ");
    } else {
      topText = t;
      bottomText = "";
    }

    makeRow(row1, topText);
    makeRow(row2, bottomText);
    row2.style.display = bottomText ? "flex" : "none";
  }

  renderFlags("");
  if (bannerInput) {
    bannerInput.addEventListener("input", (e) => renderFlags(e.target.value));
  }

  // ---------- Candles ----------
  function updateCandleCount() {
    const activeCandles = candles.filter(
      (candle) => !candle.classList.contains("out")
    ).length;
    candleCountDisplay.textContent = activeCandles;
  }

  function addCandle(left, top) {
    const candle = document.createElement("div");
    candle.className = "candle";
    candle.style.left = left + "px";
    candle.style.top = top + "px";

    const flame = document.createElement("div");
    flame.className = "flame";
    candle.appendChild(flame);

    cake.appendChild(candle);
    candles.push(candle);
    updateCandleCount();
  }

  cake.addEventListener("click", function (event) {
    const rect = cake.getBoundingClientRect();
    const left = event.clientX - rect.left;
    const top = event.clientY - rect.top;
    addCandle(left, top);
  });

  // ---------- Mic + Blow detection ----------
  function isBlowing() {
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
    }
    let average = sum / bufferLength;

    return average > 40; //
  }

  function blowOutCandles() {
    let blownOut = 0;

    if (isBlowing()) {
      candles.forEach((candle) => {
        if (!candle.classList.contains("out") && Math.random() > 0.5) {
          candle.classList.add("out");
          blownOut++;
        }
      });
    }

    if (blownOut > 0) {
      updateCandleCount();
    }
  }

  if (navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(function (stream) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        microphone = audioContext.createMediaStreamSource(stream);
        microphone.connect(analyser);
        analyser.fftSize = 256;
        setInterval(blowOutCandles, 200);
      })
      .catch(function (err) {
        console.log("Unable to access microphone: " + err);
      });
  } else {
    console.log("getUserMedia not supported on your browser!");
  }
});
