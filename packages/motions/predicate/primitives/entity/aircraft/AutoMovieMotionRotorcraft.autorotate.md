# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring the descent states course and rotor rate keys; the compiler integrates the unpowered descent and blade speed.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Concatenates entry and key cues and maps them into literal state and rate records, choosing the spin-axis sign from the authored spin setting only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionRotorcraft.autorotate` keeps its promise: Returns an entity movement declaring the descent states course and rotor rate keys; the compiler integrates the unpowered descent and blade speed. The SDK test coverage in `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.test.ts` (the autorotation lands the stock helicopter archetype on its skids, turning its main rotor) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
