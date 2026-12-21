# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionAircraft.along` returns a `{ type: "entity", course: { type: "trajectory", ... } }` declaration with an optional `+Z`-axis `rate` travel entry; bank angle, trajectory sampling and propeller rotation integration belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionAircraft.along: Returns an entity movement with an authored trajectory course and optional cruise propeller; the compiler fits the trajectory motion. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts` ("along carries the aircraft along its trajectory at cruise propeller speed") exercises `AutoMovieMotionAircraft.along` directly and asserts that along carries the aircraft along its trajectory at cruise propeller speed.
