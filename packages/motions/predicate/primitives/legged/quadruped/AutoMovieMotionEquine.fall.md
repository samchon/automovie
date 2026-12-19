# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal key times by adding authored drop, still and rise durations to the start and trajectory end, selecting side posture names from the side, without integrating the body.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.fall` keeps its promise: Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
