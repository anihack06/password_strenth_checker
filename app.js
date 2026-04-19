const WORDS = [
  "correct", "horse", "battery", "staple", "table", "river", "cloud", "stone", "maple",
  "ocean", "tiger", "falcon", "pizza", "cactus", "bridge", "mirror", "pencil", "window",
  "castle", "garden", "silver", "copper", "flame", "thunder", "crisp", "noble", "amber",
  "frost", "cedar", "swift", "brave", "bright", "delta", "folio", "green", "haven",
  "ivory", "lemon", "lunar", "mocha", "ridge", "rustic", "sage", "solar", "spark",
  "spire", "topaz", "valor", "vivid", "water", "acorn", "blaze", "depot", "ember",
  "flint", "grove", "hazel", "inlet", "lance", "lyric", "mossy", "oaken", "patch",
  "pine", "roam", "scout", "shore", "thorn", "timber", "vault", "viper", "agile",
  "bloom", "creed", "elder", "fresh", "glade", "hinge", "icing", "knack", "liner",
  "might", "night", "plush", "raven", "sleek", "trove", "unity", "verve", "yield",
  "zeal", "dusk", "cliff", "prism", "quest", "wrench", "gravel", "cobalt", "onyx"
];

const SEPARATORS = ["-", "_", ".", "~", "!", "@", "#"];
const KEYBOARD_WALKS = [
  "qwerty", "qwertyuiop", "asdfghjkl", "zxcvbnm", "qweasdzxc",
  "1qaz2wsx", "1q2w3e4r", "zaq12wsx", "!qaz@wsx", "qazwsx"
];

const LEVELS = [
  { score: 0, label: "Breached", color: "#c64d3d" },
  { score: 1, label: "Needs Work", color: "#c64d3d" },
  { score: 2, label: "Getting There", color: "#d18c1d" },
  { score: 3, label: "Fair", color: "#d6a73a" },
  { score: 4, label: "Strong", color: "#2e8b57" },
  { score: 5, label: "Excellent", color: "#21724a" }
];

const state = {
  breachedSet: new Set(),
  wordlistLoaded: false,
  sessionResults: [],
  batchResults: [],
  captchaAnswer: null,
  siteUnlocked: false
};

const els = {
  captchaGate: document.getElementById("captchaGate"),
  captchaQuestion: document.getElementById("captchaQuestion"),
  captchaInput: document.getElementById("captchaInput"),
  captchaSubmitBtn: document.getElementById("captchaSubmitBtn"),
  refreshCaptchaBtn: document.getElementById("refreshCaptchaBtn"),
  captchaMessage: document.getElementById("captchaMessage"),
  siteContent: document.getElementById("siteContent"),
  passwordInput: document.getElementById("passwordInput"),
  togglePasswordBtn: document.getElementById("togglePasswordBtn"),
  analyseBtn: document.getElementById("analyseBtn"),
  clearBtn: document.getElementById("clearBtn"),
  singleEmpty: document.getElementById("singleEmpty"),
  singleResults: document.getElementById("singleResults"),
  strengthLabel: document.getElementById("strengthLabel"),
  entropyLabel: document.getElementById("entropyLabel"),
  crackLabel: document.getElementById("crackLabel"),
  meterFill: document.getElementById("meterFill"),
  hashPreview: document.getElementById("hashPreview"),
  breachStatus: document.getElementById("breachStatus"),
  wordlistStatus: document.getElementById("wordlistStatus"),
  checklist: document.getElementById("checklist"),
  patterns: document.getElementById("patterns"),
  suggestions: document.getElementById("suggestions"),
  aiSummary: document.getElementById("aiSummary"),
  aiWhy: document.getElementById("aiWhy"),
  aiPriorities: document.getElementById("aiPriorities"),
  baseWordInput: document.getElementById("baseWordInput"),
  baseNumberInput: document.getElementById("baseNumberInput"),
  customGenerateBtn: document.getElementById("customGenerateBtn"),
  customPasswordList: document.getElementById("customPasswordList"),
  batchInput: document.getElementById("batchInput"),
  batchFileInput: document.getElementById("batchFileInput"),
  batchFileBtn: document.getElementById("batchFileBtn"),
  batchFileStatus: document.getElementById("batchFileStatus"),
  batchLoading: document.getElementById("batchLoading"),
  batchLoadingText: document.getElementById("batchLoadingText"),
  batchLoadingPercent: document.getElementById("batchLoadingPercent"),
  batchLoadingFill: document.getElementById("batchLoadingFill"),
  batchLoadingTime: document.getElementById("batchLoadingTime"),
  batchBtn: document.getElementById("batchBtn"),
  sampleBtn: document.getElementById("sampleBtn"),
  batchEmpty: document.getElementById("batchEmpty"),
  batchResults: document.getElementById("batchResults"),
  batchTotal: document.getElementById("batchTotal"),
  batchWeak: document.getElementById("batchWeak"),
  batchStrong: document.getElementById("batchStrong"),
  batchSummary: document.getElementById("batchSummary"),
  batchPatterns: document.getElementById("batchPatterns"),
  batchTableBody: document.getElementById("batchTableBody"),
  exportJsonBtn: document.getElementById("exportJsonBtn"),
  printReportBtn: document.getElementById("printReportBtn")
};

function bindEvents() {
  els.captchaSubmitBtn.addEventListener("click", () => {
    submitCaptcha();
  });

  els.refreshCaptchaBtn.addEventListener("click", () => {
    generateCaptcha();
  });

  els.captchaInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitCaptcha();
    }
  });

  els.togglePasswordBtn.addEventListener("click", () => {
    const hidden = els.passwordInput.type === "password";
    els.passwordInput.type = hidden ? "text" : "password";
    els.togglePasswordBtn.textContent = hidden ? "Hide" : "Show";
  });

  els.analyseBtn.addEventListener("click", async () => {
    const password = els.passwordInput.value;
    if (!password) return;
    const result = analysePassword(password);
    const aiFeedback = buildAiSecurityCoach(password, result);
    const entry = {
      passwordHash: await sha256(password),
      length: password.length,
      result,
      suggestions: result.suggestions,
      aiFeedback,
      timestamp: new Date().toISOString()
    };
    state.sessionResults.push(entry);
    renderSingleResult(password, entry);
  });

  els.clearBtn.addEventListener("click", () => {
    els.passwordInput.value = "";
    els.singleResults.classList.add("hidden");
    els.singleEmpty.classList.remove("hidden");
  });

  els.customGenerateBtn.addEventListener("click", () => {
    const baseWord = els.baseWordInput.value.trim();
    const baseNumber = els.baseNumberInput.value.trim();
    if (!baseWord && !baseNumber) return;
    renderCustomPasswords(generateCustomPasswords(baseWord, baseNumber, 5));
  });

  els.batchFileBtn.addEventListener("click", () => {
    els.batchFileInput.click();
  });

  els.batchFileInput.addEventListener("change", async () => {
    await loadBatchFile();
  });

  els.batchBtn.addEventListener("click", async () => {
    const lines = els.batchInput.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return;
    await reviewBatchPasswords(lines);
  });

  els.sampleBtn.addEventListener("click", () => {
    els.batchInput.value = [
      "password123",
      "Summer2024!",
      "C0ffee#Break",
      "correct-horse-battery-staple-42!"
    ].join("\n");
  });

  els.exportJsonBtn.addEventListener("click", exportJsonReport);
  els.printReportBtn.addEventListener("click", openPrintableReport);
}

async function loadBatchFile() {
  const [file] = els.batchFileInput.files || [];
  if (!file) return;

  try {
    const text = await file.text();
    const normalized = text.replace(/\r\n?/g, "\n");
    const count = normalized.split("\n").map((line) => line.trim()).filter(Boolean).length;

    els.batchInput.value = normalized.trim();
    els.batchFileStatus.textContent = `Loaded ${count} password${count === 1 ? "" : "s"} from ${file.name}`;
    els.batchFileStatus.classList.remove("hidden");
  } catch {
    els.batchFileStatus.textContent = "Could not read that file. Please try a plain text file.";
    els.batchFileStatus.classList.remove("hidden");
  }

  els.batchFileInput.value = "";
}

async function reviewBatchPasswords(lines) {
  setBatchControlsBusy(true);
  showBatchLoading();

  const startedAt = performance.now();
  try {
    const results = [];

    updateBatchLoading(0, lines.length, startedAt, "Preparing review...");
    await nextFrame();

    for (let index = 0; index < lines.length; index += 1) {
      const password = lines[index];
      const result = analysePassword(password);
      results.push({
        passwordMask: `${"*".repeat(Math.min(password.length, 6))}[${password.length}]`,
        passwordHash: await sha256(password),
        length: password.length,
        result,
        suggestions: result.suggestions,
        aiFeedback: buildAiSecurityCoach(password, result),
        timestamp: new Date().toISOString()
      });

      updateBatchLoading(index + 1, lines.length, startedAt, `Reviewing password ${index + 1} of ${lines.length}`);
      await nextFrame();
    }

    const elapsed = performance.now() - startedAt;
    if (elapsed < 500) {
      await sleep(500 - elapsed);
    }

    state.batchResults = results;
    renderBatchResults(results);
    updateBatchLoading(lines.length, lines.length, startedAt, "Review complete");
    await sleep(220);
  } finally {
    hideBatchLoading();
    setBatchControlsBusy(false);
  }
}

function setBatchControlsBusy(isBusy) {
  els.batchBtn.disabled = isBusy;
  els.batchFileBtn.disabled = isBusy;
  els.sampleBtn.disabled = isBusy;
}

function showBatchLoading() {
  els.batchLoading.classList.remove("hidden");
}

function hideBatchLoading() {
  els.batchLoading.classList.add("hidden");
}

function updateBatchLoading(done, total, startedAt, label) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const elapsedSeconds = ((performance.now() - startedAt) / 1000).toFixed(1);

  els.batchLoadingText.textContent = label;
  els.batchLoadingPercent.textContent = `${percent}%`;
  els.batchLoadingFill.style.width = `${percent}%`;
  els.batchLoadingTime.textContent = `Elapsed: ${elapsedSeconds}s`;
}

function nextFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function sleep(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function generateCaptcha() {
  const left = Math.floor(Math.random() * 8) + 2;
  const right = Math.floor(Math.random() * 8) + 1;
  const useAddition = Math.random() > 0.35;
  const first = useAddition ? left : Math.max(left, right);
  const second = useAddition ? right : Math.min(left, right);
  const operator = useAddition ? "+" : "-";

  state.captchaAnswer = useAddition ? first + second : first - second;
  els.captchaQuestion.textContent = `${first} ${operator} ${second} = ?`;
  els.captchaInput.value = "";
  els.captchaMessage.textContent = "Only after the correct answer will the website open.";
  els.captchaMessage.className = "captcha-message";
}

function submitCaptcha() {
  const rawAnswer = els.captchaInput.value.trim();
  const answer = Number(rawAnswer);

  if (!rawAnswer || !Number.isFinite(answer)) {
    els.captchaMessage.textContent = "Enter the number shown in the CAPTCHA.";
    els.captchaMessage.className = "captcha-message error";
    return;
  }

  if (answer !== state.captchaAnswer) {
    generateCaptcha();
    els.captchaMessage.textContent = "Wrong answer. Try again or use a new CAPTCHA.";
    els.captchaMessage.className = "captcha-message error";
    return;
  }

  unlockSite();
}

function unlockSite() {
  state.siteUnlocked = true;
  document.body.classList.remove("site-locked");
  els.captchaGate.setAttribute("aria-hidden", "true");
  els.siteContent.setAttribute("aria-hidden", "false");
  els.captchaMessage.textContent = "CAPTCHA passed. Opening website...";
  els.captchaMessage.className = "captcha-message success";

  window.setTimeout(() => {
    els.captchaGate.style.display = "none";
    els.passwordInput.focus();
  }, 320);
}

async function loadWordlist() {
  try {
    const response = await fetch("password-wordlist.txt");
    if (!response.ok) throw new Error();
    const text = await response.text();
    text.split(/\r?\n/).forEach((line) => {
      const item = line.trim();
      if (item) state.breachedSet.add(item);
    });
    state.wordlistLoaded = true;
    els.wordlistStatus.textContent = `${state.breachedSet.size.toLocaleString()} ready`;
  } catch {
    els.wordlistStatus.textContent = "Wordlist unavailable";
  }
}

function analysePassword(password) {
  const breached = state.wordlistLoaded && (state.breachedSet.has(password) || state.breachedSet.has(password.toLowerCase()));
  const entropy = calcEntropy(password);
  const patterns = detectPatterns(password);

  let level;
  if (breached) level = LEVELS[0];
  else if (entropy < 28) level = LEVELS[1];
  else if (entropy < 40) level = LEVELS[2];
  else if (entropy < 55) level = LEVELS[3];
  else if (entropy < 70) level = LEVELS[4];
  else level = LEVELS[5];

  const result = {
    score: level.score,
    label: level.label,
    color: level.color,
    entropy: Number(entropy.toFixed(1)),
    crack: breached ? "Instantly" : crackTime(entropy),
    pct: breached ? 2 : Math.min(100, Math.floor(entropy * 1.1)),
    breached,
    patterns
  };
  result.suggestions = getSuggestions(password, result);
  return result;
}

function calcPool(password) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33;
  return Math.max(pool, 1);
}

function calcEntropy(password) {
  let raw = password.length * Math.log2(calcPool(password));
  if (/(.)\1{2,}/.test(password)) raw -= 10;
  if (/(012|123|234|345|456|567|678|789|890|abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/i.test(password)) raw -= 8;
  if (/(qwerty|asdfgh|zxcvbn|qweasd|wasdqe)/i.test(password)) raw -= 12;
  if (/\b(19|20)\d{2}\b/.test(password)) raw -= 6;
  if (/(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(\d{2,4})/.test(password)) raw -= 6;
  return Math.max(0, raw);
}

function crackTime(bits) {
  const seconds = Math.pow(2, bits) / 1e10;
  if (seconds < 1) return "< 1 second";
  if (seconds < 60) return `${Math.floor(seconds)} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.floor(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.floor(seconds / 2592000)} months`;
  const years = seconds / 31536000;
  return years < 1e6 ? `${Math.floor(years).toLocaleString()} years` : "centuries";
}

function translateLeet(text) {
  return text
    .replace(/@/g, "a")
    .replace(/4/g, "a")
    .replace(/!/g, "i")
    .replace(/1/g, "i")
    .replace(/\|/g, "l")
    .replace(/3/g, "e")
    .replace(/0/g, "o")
    .replace(/\$/g, "s")
    .replace(/5/g, "s")
    .replace(/2/g, "z")
    .replace(/7/g, "t");
}

function detectPatterns(password) {
  const issues = [];
  const lower = password.toLowerCase();
  const leet = translateLeet(lower);
  if (/(.)\1{3,}/.test(password)) issues.push({ type: "repeat", msg: "Repeated characters detected", severity: "high" });
  if (KEYBOARD_WALKS.some((walk) => lower.includes(walk))) issues.push({ type: "keyboard", msg: "Keyboard pattern found", severity: "high" });
  if (/(012|123|234|345|456|567|678|789|890)/.test(password)) issues.push({ type: "sequence", msg: "Sequential number run found", severity: "medium" });
  if (/(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm)/.test(lower)) issues.push({ type: "alpha_seq", msg: "Sequential letters found", severity: "medium" });
  if (/\b(19|20)\d{2}\b/.test(password)) issues.push({ type: "year", msg: "Contains a year", severity: "medium" });
  if (/(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(\d{2,4})/.test(password)) issues.push({ type: "date", msg: "Looks like a date", severity: "medium" });
  if (/passw(or)?d|p@ss|p4ss/.test(leet)) issues.push({ type: "word", msg: "Contains a variation of password", severity: "high" });
  if (/(iloveyou|letmein|welcome|admin|login|qwerty)/.test(leet)) issues.push({ type: "common_word", msg: "Contains a very common word or phrase", severity: "high" });
  return issues;
}

function getSuggestions(password, result) {
  const suggestions = [];
  if (result.breached) suggestions.push("This one appears in the breach wordlist, so it is best to replace it right away.");
  if (password.length < 8) suggestions.push("It is a bit short. Try at least 8 characters, and 16+ is even better.");
  else if (password.length < 12) suggestions.push("A little more length would help a lot. Aim for 12 or more characters.");
  if (!/[A-Z]/.test(password)) suggestions.push("Try adding an uppercase letter.");
  if (!/[a-z]/.test(password)) suggestions.push("Add some lowercase letters to balance it out.");
  if (!/[0-9]/.test(password)) suggestions.push("Include at least one number.");
  if (!/[^a-zA-Z0-9]/.test(password)) suggestions.push("A symbol like ! @ # $ or % would make it stronger.");
  result.patterns.forEach((pattern) => {
    if (pattern.type === "repeat") suggestions.push("Try to avoid repeating characters like aaaa or 1111.");
    if (pattern.type === "keyboard") suggestions.push("Keyboard patterns like qwerty or asdf are easy to guess.");
    if (pattern.type === "year" || pattern.type === "date") suggestions.push("Personal dates and years are better left out.");
    if (pattern.type === "word") suggestions.push("Using the word password makes it much easier to predict.");
  });
  if (result.score >= 4 && !result.breached) suggestions.push("Nice job. Keep it unique and store it in a password manager if you can.");
  if (result.score === 5) suggestions.push("This is in a very good place. Two-factor authentication would make it even better.");
  return suggestions;
}

function buildAiSecurityCoach(password, result) {
  const missing = [];
  if (!/[A-Z]/.test(password)) missing.push("uppercase");
  if (!/[a-z]/.test(password)) missing.push("lowercase");
  if (!/[0-9]/.test(password)) missing.push("digits");
  if (!/[^a-zA-Z0-9]/.test(password)) missing.push("symbols");

  const notes = {
    repeat: "repeated characters make the structure easier to guess",
    keyboard: "keyboard walks are common cracking targets",
    sequence: "number sequences are predictable",
    alpha_seq: "letter sequences reduce randomness",
    year: "years are usually guessed early",
    date: "dates often come from personal information",
    word: "variants of password are high-risk",
    common_word: "common words appear in attacker dictionaries"
  };

  let summary = "This looks like a healthy starting point. Keeping it unique and adding 2FA where possible would make it even safer.";
  if (result.breached) summary = "This password has shown up in the breached wordlist, so it is safer to replace it with something fresh.";
  else if (result.score <= 2) summary = "This one still feels easy to guess, mostly because it is short or follows familiar patterns.";
  else if (result.score === 3) summary = "This is moving in the right direction, but a little more unpredictability would help.";

  const why = [];
  if (password.length < 12) why.push(`length is only ${password.length} characters`);
  else if (password.length < 16) why.push(`length is acceptable at ${password.length} characters, but 16+ is stronger`);
  if (missing.length) why.push(`missing ${missing.join(", ")}`);
  result.patterns.slice(0, 2).forEach((pattern) => {
    if (notes[pattern.type]) why.push(notes[pattern.type]);
  });
  if (!why.length) why.push("it uses a wider character mix and avoids the most common patterns");

  const priorities = [];
  if (result.breached) priorities.push("Replace it with a brand-new password you have not used anywhere else.");
  if (password.length < 12) priorities.push("Add more length first, because that usually gives the biggest improvement.");
  if (missing.length) priorities.push("Mix in the missing character types to make it less predictable.");
  if (result.patterns.length) priorities.push("Remove dates, sequences, and keyboard-style patterns.");
  if (result.score >= 4 && !result.breached) priorities.push("Keep it in a password manager and turn on 2FA for important accounts.");

  return { summary, why: why.slice(0, 3), priorities: priorities.slice(0, 3) };
}

function buildBatchAiSummary(results) {
  const patternCounts = {};
  let breached = 0;
  let weak = 0;
  let strong = 0;
  results.forEach((entry) => {
    if (entry.result.breached) breached += 1;
    if (entry.result.score <= 2 || entry.result.breached) weak += 1;
    if (entry.result.score >= 4 && !entry.result.breached) strong += 1;
    entry.result.patterns.forEach((pattern) => {
      patternCounts[pattern.type] = (patternCounts[pattern.type] || 0) + 1;
    });
  });
  const topPatterns = Object.entries(patternCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => `${name} (${count})`).join(", ") || "none";
  let summary = "This batch is a mix of strong and weaker choices, so there is room to make it more consistent.";
  if (!results.length) summary = "No passwords were checked yet.";
  else if (breached > 0) summary = "At least one password appears in the breached wordlist, so this batch needs attention.";
  else if (weak >= Math.max(1, Math.floor(results.length / 2))) summary = "Quite a few passwords here are still easy to guess, so this batch would benefit from stronger defaults.";
  else if (strong === results.length) summary = "This batch looks healthy overall, with every password landing in stronger ranges.";
  return { summary, topPatterns, weak, strong };
}

function randomLetters(length) {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function mutateWord(word) {
  if (!word) return "Secure";
  const cleaned = word.replace(/[^a-zA-Z0-9]/g, "");
  if (!cleaned) return "Secure";
  const variants = [
    cleaned,
    cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase(),
    cleaned.toUpperCase(),
    cleaned.toLowerCase(),
    cleaned.replace(/a/gi, "@").replace(/s/gi, "$").replace(/o/gi, "0"),
    cleaned.slice(0, 1).toUpperCase() + cleaned.slice(1).replace(/i/gi, "1").replace(/e/gi, "3")
  ];
  return variants[Math.floor(Math.random() * variants.length)];
}

function generateCustomPasswords(baseWord, baseNumber, total) {
  const items = [];
  const numberPart = (baseNumber || `${Math.floor(Math.random() * 9000) + 1000}`).replace(/[^0-9]/g, "") || "27";
  for (let i = 0; i < total; i += 1) {
    const wordPart = mutateWord(baseWord);
    const separator = SEPARATORS[Math.floor(Math.random() * SEPARATORS.length)];
    const extraFront = randomLetters(2);
    const extraBack = randomLetters(2).toUpperCase();
    const special = "!@#$%&*"[Math.floor(Math.random() * 7)];
    const optionType = i % 5;
    let password = "";

    if (optionType === 0) {
      password = `${wordPart}${separator}${numberPart}${special}${extraBack}`;
    } else if (optionType === 1) {
      password = `${extraFront}${wordPart}${special}${numberPart}`;
    } else if (optionType === 2) {
      password = `${wordPart}${extraBack}${separator}${numberPart}${special}`;
    } else if (optionType === 3) {
      password = `${special}${wordPart}${separator}${randomLetters(3)}${numberPart}`;
    } else {
      password = `${wordPart}${separator}${numberPart}${separator}${extraFront}${special}`;
    }

    items.push({ phrase: password, result: analysePassword(password) });
  }
  return items;
}

function renderCustomPasswords(items) {
  els.customPasswordList.innerHTML = "";
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "passphrase-item";
    row.innerHTML = `
      <code>${escapeHtml(item.phrase)}</code>
      <span class="score-pill" style="background:${item.result.color};color:#fff;">
        ${item.result.label} - ${item.result.entropy} bits
      </span>
    `;
    els.customPasswordList.appendChild(row);
  });
}

function renderSingleResult(password, entry) {
  els.singleEmpty.classList.add("hidden");
  els.singleResults.classList.remove("hidden");
  els.strengthLabel.textContent = entry.result.label;
  els.strengthLabel.style.color = entry.result.color;
  els.entropyLabel.textContent = `${entry.result.entropy} bits`;
  els.crackLabel.textContent = entry.result.crack;
  els.meterFill.style.width = `${entry.result.pct}%`;
  els.hashPreview.textContent = `${entry.passwordHash.slice(0, 16)}...`;
  els.breachStatus.textContent = entry.result.breached ? "Found in wordlist" : "Looks clear";
  els.breachStatus.style.color = entry.result.breached ? "#c64d3d" : "#2e8b57";

  const checklist = [
    ["12+ characters", password.length >= 12],
    ["Uppercase letter", /[A-Z]/.test(password)],
    ["Lowercase letter", /[a-z]/.test(password)],
    ["Number", /[0-9]/.test(password)],
    ["Symbol", /[^a-zA-Z0-9]/.test(password)],
    ["No repeat runs", !/(.)\1{3,}/.test(password)],
    ["No keyboard walk", !KEYBOARD_WALKS.some((walk) => password.toLowerCase().includes(walk))],
    ["Not breached", !entry.result.breached]
  ];

  renderList(els.checklist, checklist.map(([label, ok]) => `${ok ? "Good" : "Needs care"}: ${label}`));
  renderList(els.patterns, entry.result.patterns.length ? entry.result.patterns.map((pattern) => pattern.msg) : ["Nothing obvious stands out here"]);
  renderList(els.suggestions, entry.suggestions.length ? entry.suggestions : ["This already looks like a solid password"]);
  els.aiSummary.textContent = entry.aiFeedback.summary;
  renderList(els.aiWhy, entry.aiFeedback.why);
  renderList(els.aiPriorities, entry.aiFeedback.priorities);
}

function renderBatchResults(results) {
  els.batchEmpty.classList.add("hidden");
  els.batchResults.classList.remove("hidden");
  const summary = buildBatchAiSummary(results);
  els.batchTotal.textContent = String(results.length);
  els.batchWeak.textContent = String(summary.weak);
  els.batchStrong.textContent = String(summary.strong);
  els.batchSummary.textContent = summary.summary;
  els.batchPatterns.textContent = `Patterns showing up most often: ${summary.topPatterns}`;
  els.batchTableBody.innerHTML = "";
  results.forEach((entry) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(entry.passwordMask)}</td>
      <td style="color:${entry.result.color};font-weight:700;">${escapeHtml(entry.result.label)}</td>
      <td>${entry.result.entropy}</td>
      <td>${escapeHtml(entry.result.crack)}</td>
    `;
    els.batchTableBody.appendChild(row);
  });
}

function renderList(container, items) {
  container.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function exportJsonReport() {
  const payload = {
    generatedAt: new Date().toISOString(),
    sessionResults: state.sessionResults,
    batchResults: state.batchResults,
    wordlistLoaded: state.wordlistLoaded
  };
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "password-security-report.json");
}

function openPrintableReport() {
  const source = state.batchResults.length ? state.batchResults : state.sessionResults;
  const summary = buildBatchAiSummary(source);
  const rows = state.sessionResults.map((entry) => `
    <tr>
      <td>${escapeHtml(entry.passwordHash.slice(0, 16))}...</td>
      <td>${entry.length}</td>
      <td>${escapeHtml(entry.result.label)}</td>
      <td>${entry.result.entropy}</td>
      <td>${escapeHtml(entry.result.crack)}</td>
    </tr>
  `).join("");

  const html = `<!DOCTYPE html>
  <html lang="en"><head><meta charset="UTF-8"><title>Password Security Report</title>
  <style>
    body { font-family: Georgia, serif; margin: 32px; color: #1e1c17; }
    .box { border: 1px solid #ddd; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #ddd; padding: 10px; text-align: left; }
    .muted { color: #665f52; }
  </style></head><body>
  <h1>Password Security Report</h1>
  <p class="muted">Generated ${new Date().toLocaleString()}</p>
  <div class="box"><h2>AI Summary</h2><p>${escapeHtml(summary.summary)}</p><p class="muted">Common patterns: ${escapeHtml(summary.topPatterns)}</p></div>
  <div class="box"><h2>Session Results</h2><table><thead><tr><th>Hash Preview</th><th>Length</th><th>Strength</th><th>Entropy</th><th>Crack Estimate</th></tr></thead><tbody>${rows}</tbody></table></div>
  <script>window.print();</script></body></html>`;

  const reportWindow = window.open("", "_blank");
  if (reportWindow) {
    reportWindow.document.open();
    reportWindow.document.write(html);
    reportWindow.document.close();
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuffer)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

bindEvents();
generateCaptcha();
loadWordlist();
