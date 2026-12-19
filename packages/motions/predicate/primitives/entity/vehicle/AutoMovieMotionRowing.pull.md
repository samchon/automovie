# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Merges authored stroke overrides onto the cited ROWING_FIXED_SEAT data record and wraps the guide fields, without evaluating oar motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionRowing.pull` keeps its promise: Returns a vehicle movement declaring a fixed-seat rowing guide along the authored trajectory; the compiler drives the hull and stroke cycle. The SDK test coverage in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts` (a rowboat is pulled along its course and names each catch) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
