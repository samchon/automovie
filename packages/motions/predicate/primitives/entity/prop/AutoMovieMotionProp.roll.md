# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round body released over a support plane; the compiler simulates rolling and stopping.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs a literal round shape with the authored radius, gyration and optional axis and forwards the release fields and plane unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.roll: Returns a rigid movement declaring a round body released over a support plane; the compiler simulates rolling and stopping. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("roll moves a round body forward over its support plane") exercises `AutoMovieMotionProp.roll` directly and asserts that roll moves a round body forward over its support plane.
