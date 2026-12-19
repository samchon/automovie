# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a phase length ending at the catch's `caught` event; the Motion compiler measures the phase and places the catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `{ type: "operation", operation, end: "caught" }` length record.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanIntercept.solve` keeps its promise: Motion primitive. It declares a phase length ending at the catch's `caught` event; the Motion compiler measures the phase and places the catch. The intercept promise supports the catches and releases checked by `src/executable/cases/feature/catchFeatures.ts` (`catch-one-hand`, `catch-two-palms`) and `releaseFeatures.ts` (`release-held-ball`); no dedicated intercept case exists yet.
