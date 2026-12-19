# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration holding the tail raised or clamped, or shaking it once a second at 30 degrees; the compiler fits the tail motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects literal raised 40 or clamped -15 turns for held carriages, or a keyed declaration with a tail z-shake rate 1 amplitude 30 for swish, without evaluating oscillation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.tail` keeps its promise: Returns a keyed legged-pose declaration holding the tail raised or clamped, or shaking it once a second at 30 degrees; the compiler fits the tail motion. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
