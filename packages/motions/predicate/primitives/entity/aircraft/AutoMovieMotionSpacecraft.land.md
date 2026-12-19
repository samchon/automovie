# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a two-state descent course with uniform gravity and thrust limits; the compiler solves the powered landing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes start and touchdown state literals from authored fields, with the touchdown velocity formed from the given sink rate, and copies limits without integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSpacecraft.land: Returns an entity movement declaring a two-state descent course with uniform gravity and thrust limits; the compiler solves the powered landing. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` ("a powered landing sets the craft on its pad at touchdown") exercises `AutoMovieMotionSpacecraft.land` directly and asserts that a powered landing sets the craft on its pad at touchdown.
