# src/primitives/human/authoring/face/AutoMovieMotionHumanSpeech.ts#AutoMovieMotionHumanSpeech.speak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A line and the instant it begins are all it states. Mouth shapes, the instants of the words and the cut of an unfinished line are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The line passes through whole. Frames, words and visemes are neither shifted nor counted.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanSpeech.test.ts` begins one line at the start of an action and, in another play, a second later. Each play is prepared twice alike and must show the open vowel in the middle of the line and none before it, at its end or after it. It runs on one body and names no refusal of a line.

- satisfied: false
