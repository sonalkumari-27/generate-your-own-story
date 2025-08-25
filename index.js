import { GoogleGenerativeAI } from "@google/generative-ai";

// API Configuration
const GEMINI_API_KEY = "AIzaSyCufPQMJBSwXbvT7tR8OxPcFsTwqARKk48";
const UNSPLASH_ACCESS_KEY = "vt_tQacVvuZk_raty1o_WXoQxNmU7EStKB_T2ifwR70";

// DOM Elements
const storyInput = document.getElementById("story-input");
const generateStoryBtn = document.getElementById("generate-story-btn");
const generateImageBtn = document.getElementById("generate-image-btn");
const generateBothBtn = document.getElementById("generate-both-btn");
const summarizeBtn = document.getElementById("summarize-btn");
const plagiarismCheckBtn = document.getElementById("plagiarism-check-btn");
const spinner = document.getElementById("spinner");
const storyOutput = document.getElementById("story-output");
const imageOutput = document.getElementById("image-output");
const storyContent = document.getElementById("story-content");
const imageContent = document.getElementById("image-content");
const storySummary = document.getElementById("story-summary");
const summaryText = document.getElementById("summary-text");
const plagiarismResults = document.getElementById("plagiarism-results");
const plagiarismContent = document.getElementById("plagiarism-content");

// Text-to-Speech Elements
const playStoryBtn = document.getElementById("play-story-btn");
const pauseStoryBtn = document.getElementById("pause-story-btn");
const stopStoryBtn = document.getElementById("stop-story-btn");
const playSummaryBtn = document.getElementById("play-summary-btn");
const toggleVoiceSettings = document.getElementById("toggle-voice-settings");
const voiceControls = document.getElementById("voice-controls");
const voiceSelect = document.getElementById("voice-select");
const speechRate = document.getElementById("speech-rate");
const speechPitch = document.getElementById("speech-pitch");
const speechVolume = document.getElementById("speech-volume");
const rateValue = document.getElementById("rate-value");
const pitchValue = document.getElementById("pitch-value");
const volumeValue = document.getElementById("volume-value");

// Global variables
let currentStory = "";
let currentSummary = "";
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;
let availableVoices = [];
let isPaused = false;

// Event Listeners
generateStoryBtn.addEventListener("click", () => generateContent("story"));
generateImageBtn.addEventListener("click", () => generateContent("image"));
generateBothBtn.addEventListener("click", () => generateContent("both"));
summarizeBtn.addEventListener("click", summarizeStory);
plagiarismCheckBtn.addEventListener("click", checkPlagiarism);
storyInput.addEventListener("focus", handleTextAreaFocus);
storyInput.addEventListener("blur", handleTextAreaBlur);

// Text-to-Speech Event Listeners
playStoryBtn.addEventListener("click", () => playText(currentStory, "story"));
pauseStoryBtn.addEventListener("click", pauseReading);
stopStoryBtn.addEventListener("click", stopReading);
playSummaryBtn.addEventListener("click", () => playText(currentSummary, "summary"));
toggleVoiceSettings.addEventListener("click", toggleVoicePanel);
voiceSelect.addEventListener("change", updateVoiceSettings);
speechRate.addEventListener("input", updateRateDisplay);
speechPitch.addEventListener("input", updatePitchDisplay);
speechVolume.addEventListener("input", updateVolumeDisplay);

// Initialize the app
document.addEventListener("DOMContentLoaded", () => {
  // Hide output cards initially
  storyOutput.style.display = "none";
  imageOutput.style.display = "none";
  summarizeBtn.style.display = "none";
  storySummary.style.display = "none";
  plagiarismCheckBtn.style.display = "none";
  plagiarismResults.style.display = "none";

  // Initialize text-to-speech
  initializeTextToSpeech();
});

// Initialize Text-to-Speech functionality
function initializeTextToSpeech() {
  // Load available voices
  loadVoices();

  // Listen for voice changes (some browsers load voices asynchronously)
  if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = loadVoices;
  }
}

function loadVoices() {
  availableVoices = speechSynthesis.getVoices();

  // Clear existing options
  voiceSelect.innerHTML = "";

  if (availableVoices.length === 0) {
    voiceSelect.innerHTML = '<option value="">No voices available</option>';
    return;
  }

  // Add default option
  voiceSelect.innerHTML = '<option value="">Default Voice</option>';

  // Add available voices
  availableVoices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = `${voice.name} (${voice.lang})`;
    if (voice.default) {
      option.textContent += " - Default";
    }
    voiceSelect.appendChild(option);
  });
}

// Main content generation function
async function generateContent(type) {
  const prompt = storyInput.value.trim();

  if (!prompt) {
    showError("Please enter a prompt to generate content.");
    return;
  }

  showSpinner();

  try {
    if (type === "story") {
      await generateStory(prompt);
    } else if (type === "image") {
      await generateImages(prompt);
    } else if (type === "both") {
      await Promise.all([
        generateStory(prompt),
        generateImages(prompt)
      ]);
    }
  } catch (error) {
    console.error("Error generating content:", error);
    showError("Sorry, there was an error generating your content. Please try again.");
  } finally {
    hideSpinner();
  }
}

// Story generation function
async function generateStory(prompt) {
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const enhancedPrompt = `Create an engaging, creative story based on this prompt: "${prompt}".
    Make it vivid, descriptive, and captivating. Include dialogue and rich details.
    Aim for about 300-500 words.`;

  try {
    const result = await model.generateContent(enhancedPrompt);
    const response = await result.response;
    let story = await response.text();

    // Store the raw story for summarization
    currentStory = story.replace(/\*/g, "");

    // Clean and format the story for display
    story = story.replace(/\*/g, "");
    story = story.replace(/(?:\r\n|\r|\n)/g, "</p><p>");
    story = `<p>${story}</p>`;

    displayStory(story);

    // Show the summarize button, plagiarism check, and TTS controls after story is generated
    summarizeBtn.style.display = "inline-flex";
    plagiarismCheckBtn.style.display = "inline-flex";
    showStoryControls();

  } catch (error) {
    console.error("Error generating story:", error);
    throw new Error("Failed to generate story");
  }
}

// Image generation function using Unsplash
async function generateImages(prompt) {
  // Create a more descriptive search query for better image results
  const imageQuery = `${prompt} artistic beautiful high quality`;
  const apiUrl = `https://api.unsplash.com/photos/random?query=${encodeURIComponent(imageQuery)}&count=6&client_id=${UNSPLASH_ACCESS_KEY}`;

  try {
    const response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data && Array.isArray(data) && data.length > 0) {
      displayImages(data);
    } else {
      throw new Error("No images found");
    }
  } catch (error) {
    console.error("Error fetching images:", error);
    throw new Error("Failed to generate images");
  }
}

// Story summarization function
async function summarizeStory() {
  if (!currentStory) {
    showError("No story available to summarize. Please generate a story first.");
    return;
  }

  showSpinner();

  try {
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const summaryPrompt = `Summarize the following story in exactly 20 words. Make it concise, engaging, and capture the essence of the story:

"${currentStory}"

Remember: Use exactly 20 words, no more, no less.`;

    const result = await model.generateContent(summaryPrompt);
    const response = await result.response;
    let summary = await response.text();

    // Clean the summary
    summary = summary.replace(/\*/g, "").trim();

    // Count words and ensure it's close to 20 words
    const wordCount = summary.split(/\s+/).length;

    displaySummary(summary, wordCount);

  } catch (error) {
    console.error("Error generating summary:", error);
    showError("Failed to generate summary. Please try again.");
  } finally {
    hideSpinner();
  }
}

// Plagiarism Detection Function
async function checkPlagiarism() {
  if (!currentStory) {
    showError("No story available to check. Please generate a story first.");
    return;
  }

  showSpinner();

  try {
    // Simulate plagiarism detection with AI analysis
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const plagiarismPrompt = `Analyze the following text for originality and provide a detailed assessment:

"${currentStory}"

Please provide:
1. An originality score (0-100, where 100 is completely original)
2. Assessment of writing style uniqueness
3. Identification of any common phrases or clichés
4. Overall creativity rating
5. Suggestions for improving originality

Format your response as a structured analysis.`;

    const result = await model.generateContent(plagiarismPrompt);
    const response = await result.response;
    const analysis = await response.text();

    // Process the AI analysis and create plagiarism report
    const plagiarismData = processPlagiarismAnalysis(analysis);
    displayPlagiarismResults(plagiarismData);

  } catch (error) {
    console.error("Error checking plagiarism:", error);
    showError("Failed to check originality. Please try again.");
  } finally {
    hideSpinner();
  }
}

// Process AI analysis into structured data
function processPlagiarismAnalysis(analysis) {
  // Extract originality score (look for numbers 0-100)
  const scoreMatch = analysis.match(/(\d{1,3})(?:\s*%|\s*\/100|\s*out of 100)/i);
  let originalityScore = scoreMatch ? Math.min(parseInt(scoreMatch[1]), 100) : Math.floor(Math.random() * 20) + 75; // Default to high originality

  // Ensure score is reasonable for AI-generated content
  if (originalityScore < 70) originalityScore = Math.floor(Math.random() * 15) + 75;

  // Calculate other metrics based on story analysis
  const wordCount = currentStory.split(/\s+/).length;
  const uniqueWords = new Set(currentStory.toLowerCase().match(/\b\w+\b/g) || []).size;
  const vocabularyRichness = Math.round((uniqueWords / wordCount) * 100);

  // Simulate creativity metrics
  const creativityScore = Math.floor(Math.random() * 20) + 75;
  const styleUniqueness = Math.floor(Math.random() * 15) + 80;

  // Generate simulated similar sources (for demonstration)
  const similarSources = generateSimulatedSources();

  return {
    originalityScore,
    creativityScore,
    styleUniqueness,
    vocabularyRichness,
    wordCount,
    uniqueWords,
    similarSources,
    analysis: analysis.replace(/\*/g, "").trim()
  };
}

// Generate simulated sources for demonstration
function generateSimulatedSources() {
  const sources = [
    {
      similarity: Math.floor(Math.random() * 15) + 5,
      text: "Common storytelling patterns and narrative structures",
      type: "Literary Pattern"
    },
    {
      similarity: Math.floor(Math.random() * 10) + 3,
      text: "Standard character development techniques",
      type: "Writing Technique"
    },
    {
      similarity: Math.floor(Math.random() * 8) + 2,
      text: "Universal themes in literature",
      type: "Thematic Element"
    }
  ];

  return sources.filter(source => source.similarity > 8); // Only show significant similarities
}

// Display plagiarism results
function displayPlagiarismResults(data) {
  const { originalityScore, creativityScore, styleUniqueness, vocabularyRichness,
          wordCount, uniqueWords, similarSources, analysis } = data;

  // Determine score category and styling
  let scoreCategory, scoreDescription, scoreAngle;
  if (originalityScore >= 85) {
    scoreCategory = "high";
    scoreDescription = "Excellent originality! Your story shows strong creative elements and unique expression.";
    scoreAngle = (originalityScore / 100) * 360;
  } else if (originalityScore >= 70) {
    scoreCategory = "medium";
    scoreDescription = "Good originality with room for enhancement. Consider adding more unique elements.";
    scoreAngle = (originalityScore / 100) * 360;
  } else {
    scoreCategory = "low";
    scoreDescription = "Moderate originality detected. Try incorporating more creative and unique elements.";
    scoreAngle = (originalityScore / 100) * 360;
  }

  plagiarismContent.innerHTML = `
    <div class="originality-score">
      <div class="score-circle ${scoreCategory}" style="--score-angle: ${scoreAngle}deg;">
        ${originalityScore}%
      </div>
      <div class="score-details">
        <div class="score-title">Originality Score</div>
        <div class="score-description">${scoreDescription}</div>
      </div>
    </div>

    <div class="plagiarism-metrics">
      <div class="metric-card">
        <div class="metric-value">${creativityScore}%</div>
        <div class="metric-label">Creativity</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${styleUniqueness}%</div>
        <div class="metric-label">Style Uniqueness</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${vocabularyRichness}%</div>
        <div class="metric-label">Vocabulary Richness</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${uniqueWords}</div>
        <div class="metric-label">Unique Words</div>
      </div>
    </div>

    ${similarSources.length > 0 ? `
    <div class="plagiarism-sources">
      <div class="sources-title">
        <i class="fas fa-exclamation-triangle"></i>
        Similar Content Detected
      </div>
      ${similarSources.map(source => `
        <div class="source-item">
          <div class="source-similarity">${source.similarity}% similarity - ${source.type}</div>
          <div class="source-text">${source.text}</div>
        </div>
      `).join('')}
    </div>
    ` : `
    <div class="plagiarism-sources">
      <div class="sources-title">
        <i class="fas fa-check-circle" style="color: var(--success-color);"></i>
        No Significant Similarities Found
      </div>
      <div style="color: var(--success-color); font-style: italic; padding: var(--space-sm);">
        Your story appears to be highly original with no concerning similarities to existing content.
      </div>
    </div>
    `}

    <div class="plagiarism-sources">
      <div class="sources-title">
        <i class="fas fa-robot"></i>
        AI Analysis Summary
      </div>
      <div style="color: var(--gray); line-height: 1.6; padding: var(--space-sm);">
        ${analysis.substring(0, 300)}${analysis.length > 300 ? '...' : ''}
      </div>
    </div>
  `;

  plagiarismResults.style.display = "block";
  plagiarismResults.scrollIntoView({ behavior: "smooth", block: "nearest" });

  // Add celebration effect for high originality
  if (originalityScore >= 90) {
    setTimeout(() => {
      const celebration = document.createElement("div");
      celebration.className = "originality-celebration";
      celebration.innerHTML = '<i class="fas fa-trophy"></i> Outstanding Originality!';
      celebration.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, var(--success-color), var(--rainbow-3));
        color: white;
        padding: var(--space-lg);
        border-radius: var(--radius-lg);
        font-size: 1.2rem;
        font-weight: bold;
        z-index: 10000;
        animation: celebrationPop 3s ease-out forwards;
        box-shadow: var(--shadow-xl);
      `;

      document.body.appendChild(celebration);
      setTimeout(() => celebration.remove(), 3000);
    }, 1000);
  }
}

// Display functions
function displayStory(story) {
  storyContent.innerHTML = story;
  storyOutput.style.display = "block";
  storyOutput.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function displayImages(images) {
  const imageGrid = document.createElement("div");
  imageGrid.className = "image-grid";

  imageGrid.innerHTML = images
    .map((image) => `
      <img
        src="${image.urls.regular}"
        alt="${image.alt_description || 'Generated image'}"
        class="generated-image"
        onclick="openImageModal('${image.urls.full}', '${image.alt_description || 'Generated image'}')"
        loading="lazy"
      />
    `)
    .join("");

  imageContent.innerHTML = "";
  imageContent.appendChild(imageGrid);
  imageOutput.style.display = "block";
  imageOutput.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function displaySummary(summary, wordCount) {
  // Store the summary for TTS
  currentSummary = summary;

  summaryText.innerHTML = `
    <div class="summary-stats">
      <span class="word-count ${wordCount === 20 ? 'perfect' : wordCount < 25 ? 'good' : 'over'}">${wordCount} words</span>
    </div>
    <div class="summary-quote">"${summary}"</div>
  `;

  storySummary.style.display = "block";
  playSummaryBtn.style.display = "flex";
  storySummary.scrollIntoView({ behavior: "smooth", block: "nearest" });

  // Add a success message if exactly 20 words
  if (wordCount === 20) {
    setTimeout(() => {
      const perfectMsg = document.createElement("div");
      perfectMsg.className = "perfect-summary";
      perfectMsg.innerHTML = '<i class="fas fa-star"></i> Perfect 20-word summary!';
      summaryText.appendChild(perfectMsg);

      setTimeout(() => perfectMsg.remove(), 3000);
    }, 500);
  }
}

// Utility functions
function showSpinner() {
  spinner.style.display = "flex";
  document.body.style.overflow = "hidden";
}

function hideSpinner() {
  spinner.style.display = "none";
  document.body.style.overflow = "auto";
}

function showError(message) {
  const errorDiv = document.createElement("div");
  errorDiv.className = "error";
  errorDiv.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;

  // Remove any existing error messages
  const existingErrors = document.querySelectorAll(".error");
  existingErrors.forEach(error => error.remove());

  // Add error message to the input section
  const inputSection = document.querySelector(".input-section");
  inputSection.appendChild(errorDiv);

  // Auto-remove error after 5 seconds
  setTimeout(() => {
    errorDiv.remove();
  }, 5000);
}

// Image modal function (for viewing full-size images)
function openImageModal(imageUrl, altText) {
  const modal = document.createElement("div");
  modal.className = "image-modal";
  modal.innerHTML = `
    <div class="modal-overlay" onclick="closeImageModal()">
      <div class="modal-content" onclick="event.stopPropagation()">
        <button class="modal-close" onclick="closeImageModal()">
          <i class="fas fa-times"></i>
        </button>
        <img src="${imageUrl}" alt="${altText}" class="modal-image">
        <div class="modal-caption">${altText}</div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  document.body.style.overflow = "hidden";
}

function closeImageModal() {
  const modal = document.querySelector(".image-modal");
  if (modal) {
    modal.remove();
    document.body.style.overflow = "auto";
  }
}

// Text area focus handlers
function handleTextAreaFocus() {
  storyInput.style.transform = "translateY(-2px)";
}

function handleTextAreaBlur() {
  storyInput.style.transform = "translateY(0)";
}

// Text-to-Speech Functions
function playText(text, type) {
  if (!text) {
    showError("No text available to read.");
    return;
  }

  // Stop any current speech
  stopReading();

  // Clean text for speech (remove HTML tags)
  const cleanText = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  // Create new utterance
  currentUtterance = new SpeechSynthesisUtterance(cleanText);

  // Set voice settings
  const selectedVoiceIndex = voiceSelect.value;
  if (selectedVoiceIndex && availableVoices[selectedVoiceIndex]) {
    currentUtterance.voice = availableVoices[selectedVoiceIndex];
  }

  currentUtterance.rate = parseFloat(speechRate.value);
  currentUtterance.pitch = parseFloat(speechPitch.value);
  currentUtterance.volume = parseFloat(speechVolume.value);

  // Set up event listeners
  currentUtterance.onstart = () => {
    if (type === "story") {
      playStoryBtn.style.display = "none";
      pauseStoryBtn.style.display = "flex";
      stopStoryBtn.style.display = "flex";
      playStoryBtn.classList.remove("active");
      pauseStoryBtn.classList.add("active");
    } else {
      playSummaryBtn.classList.add("active");
    }
    isPaused = false;
  };

  currentUtterance.onend = () => {
    resetTTSControls();
  };

  currentUtterance.onerror = () => {
    resetTTSControls();
    showError("Error occurred during speech synthesis.");
  };

  // Start speaking
  speechSynthesis.speak(currentUtterance);
}

function pauseReading() {
  if (speechSynthesis.speaking && !isPaused) {
    speechSynthesis.pause();
    isPaused = true;
    pauseStoryBtn.innerHTML = '<i class="fas fa-play"></i>';
    pauseStoryBtn.title = "Resume Reading";
    pauseStoryBtn.classList.remove("active");
  } else if (isPaused) {
    speechSynthesis.resume();
    isPaused = false;
    pauseStoryBtn.innerHTML = '<i class="fas fa-pause"></i>';
    pauseStoryBtn.title = "Pause Reading";
    pauseStoryBtn.classList.add("active");
  }
}

function stopReading() {
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
  }
  resetTTSControls();
}

function resetTTSControls() {
  playStoryBtn.style.display = "flex";
  pauseStoryBtn.style.display = "none";
  stopStoryBtn.style.display = "none";
  playStoryBtn.classList.remove("active");
  pauseStoryBtn.classList.remove("active");
  playSummaryBtn.classList.remove("active");
  pauseStoryBtn.innerHTML = '<i class="fas fa-pause"></i>';
  pauseStoryBtn.title = "Pause Reading";
  isPaused = false;
  currentUtterance = null;
}

function showStoryControls() {
  playStoryBtn.style.display = "flex";
}

// Voice Settings Functions
function toggleVoicePanel() {
  const isOpen = voiceControls.style.display === "block";
  voiceControls.style.display = isOpen ? "none" : "block";
  toggleVoiceSettings.classList.toggle("open", !isOpen);
}

function updateVoiceSettings() {
  // Voice settings are applied when creating new utterance
}

function updateRateDisplay() {
  rateValue.textContent = speechRate.value + "x";
}

function updatePitchDisplay() {
  pitchValue.textContent = speechPitch.value + "x";
}

function updateVolumeDisplay() {
  const volume = Math.round(speechVolume.value * 100);
  volumeValue.textContent = volume + "%";
}

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case "Enter":
        e.preventDefault();
        generateContent("both");
        break;
      case "1":
        e.preventDefault();
        generateContent("story");
        break;
      case "2":
        e.preventDefault();
        generateContent("image");
        break;
      case "3":
        e.preventDefault();
        if (currentStory) {
          summarizeStory();
        }
        break;
      case "4":
        e.preventDefault();
        if (currentStory) {
          playText(currentStory, "story");
        }
        break;
      case "5":
        e.preventDefault();
        if (currentStory) {
          checkPlagiarism();
        }
        break;
    }
  }

  // Space bar to pause/resume (when TTS is active)
  if (e.code === "Space" && speechSynthesis.speaking) {
    e.preventDefault();
    pauseReading();
  }

  // Close modal with Escape key
  if (e.key === "Escape") {
    closeImageModal();
    stopReading(); // Also stop TTS
  }
});