# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a finger-only `handShape` with the named shape, optional curl and window; the Motion compiler solves the digit angles and checks clearances.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `{ type: "handShape", props }` record unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.shape` keeps its promise: Motion primitive. It declares a finger-only `handShape` with the named shape, optional curl and window; the Motion compiler solves the digit angles and checks clearances. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/dartFeatures.ts` (darts-throw-right) and `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
