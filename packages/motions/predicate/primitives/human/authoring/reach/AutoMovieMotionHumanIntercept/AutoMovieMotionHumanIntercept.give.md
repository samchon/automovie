# src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open-handed stop that gives with a flying prop without catching it; the Motion compiler solves the contact surfaces and rebound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and, after separating `sides`, emits the literal `{ type: "surface", sides }` receiver in an `intercept` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanIntercept.give` keeps its promise: Motion primitive. It declares an open-handed stop that gives with a flying prop without catching it; the Motion compiler solves the contact surfaces and rebound. The intercept promise supports the catches and releases checked by `src/executable/cases/feature/catchFeatures.ts` (`catch-one-hand`, `catch-two-palms`) and `releaseFeatures.ts` (`release-held-ball`); no dedicated intercept case exists yet.
