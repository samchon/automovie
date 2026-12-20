# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration carries the model reference, course and optional shaft rates. The compiler integrates the rates and resolves leg times.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionAircraft.along: Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts` ("along carries the aircraft along its trajectory at cruise propeller speed") exercises `AutoMovieMotionAircraft.along` directly and asserts that along carries the aircraft along its trajectory at cruise propeller speed.
