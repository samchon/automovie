# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Layer the longitudinal tumble from prepareLogRoll over the entered lying base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pairs the operation and clock from AutoMovieMotionHumanBase.prepareLogRoll as a "tumble" part over AutoMovieMotionHumanBase.lie() with names.end bound to ["rolled", "settled"]. Computes no longitudinal roll angles, lateral displacement or body-roll inertia.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks the start and both end names. This SDK case is unverified.
