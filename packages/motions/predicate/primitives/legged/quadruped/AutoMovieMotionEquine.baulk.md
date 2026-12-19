# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for bracing back and down against forward travel; the compiler fits the braced support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls shift with literal back 0.12 m and down 0.02 m values, without computing traction or force.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.baulk` keeps its promise: Returns the keyed legged-pose declaration for bracing back and down against forward travel; the compiler fits the braced support. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
