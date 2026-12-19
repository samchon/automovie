# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Merges authored stroke overrides onto the cited ROWING_FIXED_SEAT data record and wraps the guide fields, without evaluating oar motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRowing.pull: Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts` ("a rowboat is pulled along its course and names each catch") exercises `AutoMovieMotionRowing.pull` directly and asserts that a rowboat is pulled along its course and names each catch.
