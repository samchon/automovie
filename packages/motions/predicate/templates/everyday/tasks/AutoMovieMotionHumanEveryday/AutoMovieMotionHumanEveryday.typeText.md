# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared two-handed typing action from src/internal/everyday/everydayTypeText.ts#everydayTypeText for the keyboard home row, text and optional pause, composing both hands and key events for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.typeText calls everydayTypeText, which emits the authored typing posture, finger key sequences and support declarations; the Motion compiler fits the hands and checks key contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `presses each text key in order and delays after an authored pause` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` drives `AutoMovieMotionHumanEveryday.typeText` on a keyboard fixture with a two-letter word and a pauseAfter key delay, expecting one ordered press event per character, relax and decisive cues, a larger gap after the paused key, and refusal of an unsupported character; the compiler currently stops at `phases[0].length.operation: the compiler has no law that times "pressSites" yet`.
