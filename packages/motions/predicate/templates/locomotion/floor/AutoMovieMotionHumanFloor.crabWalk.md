# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use prepareCrabWalk to link settling to chest-up travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pairs the operation and clock from AutoMovieMotionHumanBase.prepareCrabWalk with names.end bound to "arrived" inside play. Computes no inverted torso height, arm-leg step cadence or arrival trajectory geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"the three forms of travel on hands and feet reach their travel phase"`). The test prepares `crabWalk` (`count: 1`, `lift: 0.04`, `lower: 1`, `cycle: 1.2`, `to: { x: 0, y: 0, z: -0.35 }`) through `AutoMovieCompiler.motion.prepare` and asserts `settled` precedes `arrived`.
