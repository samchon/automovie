# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for rearing from a square stand with a gathered entry; the compiler fits the hooves and body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal start and end share keys and a stand gather shifted down 0.06 m, without solving posture or support.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.rear` keeps its promise: Returns the keyed legged-pose declaration for rearing from a square stand with a gathered entry; the compiler fits the hooves and body. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
