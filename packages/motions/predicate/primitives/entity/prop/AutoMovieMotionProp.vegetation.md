# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a branch bent by the authored wind without a rig; the compiler computes the sway.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the branch base, direction and remaining branch fields into a literal sway travel record with the wind.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.vegetation: Returns an entity movement declaring a branch bent by the authored wind without a rig; the compiler computes the sway. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("a wind leans the stock flower") exercises `AutoMovieMotionProp.vegetation` directly and asserts that a wind leans the stock flower.
