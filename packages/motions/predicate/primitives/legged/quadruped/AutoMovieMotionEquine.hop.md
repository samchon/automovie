# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steps program lifting both fores together then the hinds in sequence; the compiler solves the hopping strides.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal sequence with paired fores at pitch 6 and single hinds from the authored count and stride length, without footfall timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.hop` keeps its promise: Returns a steps program lifting both fores together then the hinds in sequence; the compiler solves the hopping strides. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
