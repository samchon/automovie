# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a three-hoof stand declaration with one fore or hind limb folded through the hold; the compiler fits the folded limb.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects the cited EQUINE_FOLDS fore or hind tuple from the authored limb and delegates to declareEquineFold, without bend solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.lift` keeps its promise: Returns a three-hoof stand declaration with one fore or hind limb folded through the hold; the compiler fits the folded limb. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
