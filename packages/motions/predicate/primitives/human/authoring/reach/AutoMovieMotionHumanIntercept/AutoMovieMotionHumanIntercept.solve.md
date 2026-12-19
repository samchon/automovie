# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a phase length ending at the catch's `caught` event; the Motion compiler measures the phase and places the catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `{ type: "operation", operation, end: "caught" }` length record.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanIntercept.solve: Motion primitive. It declares a phase length ending at the catch's `caught` event; the Motion compiler measures the phase and places the catch. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.test.ts` ("intercept solve declares a caught operation length") exercises `AutoMovieMotionHumanIntercept.solve` directly and asserts that intercept solve declares a caught operation length.
