# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration with neck and trunk shakes at three cycles a second over planted hooves; the compiler animates the shivering body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal keyed request with empty keys and two shake records carrying amplitudes 25 and 6 at rate 3, without sampling rotations.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.shake` keeps its promise: Returns a keyed legged-pose declaration with neck and trunk shakes at three cycles a second over planted hooves; the compiler animates the shivering body. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
