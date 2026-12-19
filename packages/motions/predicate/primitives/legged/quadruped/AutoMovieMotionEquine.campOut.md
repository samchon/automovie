# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration with both hind hooves 0.2 m behind and tail raised 40 degrees; the compiler fits the camp-out posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the two hind limb names to literal rest-frame reaches and a tail turn record, then calls declareEquineAct without solving the pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.campOut` keeps its promise: Returns a keyed stand declaration with both hind hooves 0.2 m behind and tail raised 40 degrees; the compiler fits the camp-out posture. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
