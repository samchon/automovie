# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration moving the horse over its planted hooves between two stands; the compiler fits the body shift.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with two literal stand share keys carrying the authored shift vector, without evaluating balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.shift` keeps its promise: Returns a keyed legged-pose declaration moving the horse over its planted hooves between two stands; the compiler fits the body shift. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
