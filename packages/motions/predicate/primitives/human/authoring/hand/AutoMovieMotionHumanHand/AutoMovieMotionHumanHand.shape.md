# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a finger-only `handShape` with the named shape, optional curl and window; the Motion compiler solves the digit angles and checks clearances.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `{ type: "handShape", props }` record unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.shape: Motion primitive. It declares a finger-only `handShape` with the named shape, optional curl and window; the Motion compiler solves the digit angles and checks clearances. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand shape keeps the hand, shape, curl and window") exercises `AutoMovieMotionHumanHand.shape` directly and asserts that hand shape keeps the hand, shape, curl and window.
