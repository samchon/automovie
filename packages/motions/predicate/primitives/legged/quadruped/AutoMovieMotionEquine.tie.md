# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a hitch movement declaring the authored halter-hitch rope passes with start and end times; the compiler schedules and solves the rope passes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes the fixed pass descriptors and computes each pass window from the authored start and pass duration, without solving rope geometry or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.tie` keeps its promise: Returns a hitch movement declaring the authored halter-hitch rope passes with start and end times; the compiler schedules and solves the rope passes. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
