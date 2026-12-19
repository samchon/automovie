# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared two-handed typing action from src/internal/everyday/everydayTypeText.ts#everydayTypeText for the keyboard home row, text and optional pause, composing both hands and key events for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.typeText calls everydayTypeText, which emits the authored typing posture, finger key sequences and support declarations; the Motion compiler fits the hands and checks key contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanEveryday.typeText declares typing the authored text on a staged keyboard from the entry posture with skill-driven key events and an optional pause; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.
