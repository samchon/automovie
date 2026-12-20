# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The keyboard, text and one-based pause bind the same typing operation for timing and pressing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.typeText binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanEveryday.typeText` types the authored text with both hands on a keyboard's home row, publishing one press per character, extending the gap after an authored `pauseAfter` key and refusing an unsupported character; its test `presses each text key in order and delays after an authored pause` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` specifies ordered press events, relax and decisive cues, the `press.travel` and `press.hold` defaults, joint finger tracks and a carrying limb track, the touch-typing fingertip within 2 mm of each typed `h` and `i` key at the press instant, the longer paused gap and the unsupported-character refusal.
