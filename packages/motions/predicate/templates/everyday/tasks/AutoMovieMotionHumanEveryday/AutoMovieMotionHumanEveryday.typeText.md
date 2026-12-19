# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared two-handed typing action from src/internal/everyday/everydayTypeText.ts#everydayTypeText for the keyboard home row, text and optional pause, composing both hands and key events for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.typeText calls everydayTypeText, which emits the authored typing posture, finger key sequences and support declarations; the Motion compiler fits the hands and checks key contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanEveryday.typeText` types the authored text with both hands on a keyboard's home row, publishing one press per character, extending the gap after an authored `pauseAfter` key, keeping the entered supports and refusing an unsupported character; its test `presses each text key in order and delays after an authored pause` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` specifies ordered press events, relax and decisive cues, the longer paused gap and the unsupported-character refusal, while recording the compiler diagnostic `phases[0].length.operation: the compiler has no law that times "pressSites" yet`.
