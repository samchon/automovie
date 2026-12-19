# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a two-state descent course with uniform gravity and thrust limits; the compiler solves the powered landing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes start and touchdown state literals from authored fields, with the touchdown velocity formed from the given sink rate, and copies limits without integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSpacecraft.land` keeps its promise: Returns an entity movement declaring a two-state descent course with uniform gravity and thrust limits; the compiler solves the powered landing. The SDK test coverage in `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` (a powered landing sets the craft on its pad at touchdown) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
