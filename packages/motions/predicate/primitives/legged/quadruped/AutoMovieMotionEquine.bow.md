# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration with one foreleg stretched forward and the other knelt; the compiler fits the bow.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal kneel keys carrying a rest-frame reach to the authored stretch point, without solving the leg.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.bow` keeps its promise: Returns a keyed legged-pose declaration with one foreleg stretched forward and the other knelt; the compiler fits the bow. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
