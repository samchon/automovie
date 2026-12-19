# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for dropping and drawing back in place over planted hooves; the compiler fits the startled stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to shift with literal drop 0.05 m and back 0.06 m values, adding no balance or timing calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquine.startle` keeps its promise: Returns the keyed legged-pose declaration for dropping and drawing back in place over planted hooves; the compiler fits the startled stance. The equine legged-pose shared laws are exercised by the horse cases in `src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` and the tempo cases in `AutoMovieMotionLegged.test.ts`; no dedicated SDK case yet drives this halted act through the public performance.
