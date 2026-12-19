# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a three-hoof stand declaration folding one hind limb forward toward the belly; the compiler fits the cow-kick pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineFold with the side's hind link and the cited EQUINE_FOLDS.cowKick tuple, without solving leg motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.cowKick` keeps its promise: Returns a three-hoof stand declaration folding one hind limb forward toward the belly; the compiler fits the cow-kick pose. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
