# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a branch bent by the authored wind without a rig; the compiler computes the sway.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the branch base, direction and remaining branch fields into a literal sway travel record with the wind.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.vegetation` keeps its promise: Returns an entity movement declaring a branch bent by the authored wind without a rig; the compiler computes the sway. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
