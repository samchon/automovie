# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring start and end attitudes and angular drive limits for a turn in place; the compiler solves the slew.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal start and end state records from the authored quaternions and position, copying rate, acceleration and jerk limits unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSpacecraft.slew` keeps its promise: Returns an entity movement declaring start and end attitudes and angular drive limits for a turn in place; the compiler solves the slew. The SDK test coverage in `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` (a slew turns the craft in place from one attitude to the other) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
