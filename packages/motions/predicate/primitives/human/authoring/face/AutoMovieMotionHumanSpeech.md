# src/primitives/human/authoring/face/AutoMovieMotionHumanSpeech.ts#AutoMovieMotionHumanSpeech.speak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A line and the instant it begins are all it states. Mouth shapes, the instants of the words and the cut of an unfinished line are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The line passes through whole. Frames, words and visemes are neither shifted nor counted.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanSpeech.test.ts` starts a line one second into an action and asks for a closed jaw before it, an open one on its vowel and a jaw that has closed again in the silence at its end.
