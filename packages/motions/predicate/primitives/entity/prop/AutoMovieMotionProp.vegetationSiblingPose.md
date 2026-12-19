# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a fixed plant and declaring multiple branch or twig hinges with a shared wind window; the compiler computes their sway.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal placement course, sway travel with branch list and wind record, and start/end window from authored fields only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.vegetationSiblingPose: Returns an entity movement placing a fixed plant and declaring multiple branch or twig hinges with a shared wind window; the compiler computes their sway. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("vegetationSiblingPose bends every branch on the fixed plant in one wind") exercises `AutoMovieMotionProp.vegetationSiblingPose` directly and asserts that vegetationSiblingPose bends every branch on the fixed plant in one wind.
