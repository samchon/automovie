# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use prepareCrabWalk to link settling to chest-up travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pairs the operation and clock from AutoMovieMotionHumanBase.prepareCrabWalk with names.end bound to "arrived" inside play. Computes no inverted torso height, arm-leg step cadence or arrival trajectory geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test requires arrival after settling. This SDK case is unverified.
