# src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.ocean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring the authored Gerstner components or wind-sea surface; the compiler evaluates the water surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the given surface descriptor directly as the literal displacement object, deriving no amplitude or phase.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionWave.ocean` keeps its promise: Returns a surface movement declaring the authored Gerstner components or wind-sea surface; the compiler evaluates the water surface. The SDK test coverage in `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.test.ts` (an ocean wave moves the water within its amplitude about the level) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
