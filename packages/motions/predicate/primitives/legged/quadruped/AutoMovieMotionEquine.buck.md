# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an alternating legged-pose program of bucks and stands with the authored count and pitch; the compiler solves the bucking motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal alternating request with pair buck/stand, count default one, finish first, downward pitch and stand gather shift, reading no body state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.buck` keeps its promise: Returns an alternating legged-pose program of bucks and stands with the authored count and pitch; the compiler solves the bucking motion. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
