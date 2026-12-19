# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a fixed plant and declaring multiple branch or twig hinges with a shared wind window; the compiler computes their sway.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal placement course, sway travel with branch list and wind record, and start/end window from authored fields only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.vegetationSiblingPose` keeps its promise: Returns an entity movement placing a fixed plant and declaring multiple branch or twig hinges with a shared wind window; the compiler computes their sway. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
