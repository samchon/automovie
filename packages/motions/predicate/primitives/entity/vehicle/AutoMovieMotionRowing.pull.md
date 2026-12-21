# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionRowing.pull` forwards the fixed-seat `IPull` stroke and trajectory directly to `AutoMovieMotionVehicle.drive({ ...course, rowing: stroke })`, leaving hull kinematics, catch timing and blade motion to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRowing.pull: Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts` ("a rowboat is pulled along its course and names each catch") exercises `AutoMovieMotionRowing.pull` directly and asserts that a rowboat is pulled along its course and names each catch.
