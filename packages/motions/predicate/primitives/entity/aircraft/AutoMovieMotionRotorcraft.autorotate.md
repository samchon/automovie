# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring the descent states course and rotor rate keys; the compiler integrates the unpowered descent and blade speed.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Concatenates entry and key cues and maps them into literal state and rate records, choosing the spin-axis sign from the authored spin setting only.
