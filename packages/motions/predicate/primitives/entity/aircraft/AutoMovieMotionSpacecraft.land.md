# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a two-state descent course with uniform gravity and thrust limits; the compiler solves the powered landing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes start and touchdown state literals from authored fields, with the touchdown velocity formed from the given sink rate, and copies limits without integration.
