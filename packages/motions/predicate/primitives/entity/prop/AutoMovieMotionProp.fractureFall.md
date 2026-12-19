# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a prop breaking at a cue and its pieces falling to rest on a level floor; the compiler simulates the fall and settlement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the break and level support plane literal records from authored fields and the fragment end time, without computing piece poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.fractureFall` keeps its promise: Returns a rigid movement declaring a prop breaking at a cue and its pieces falling to rest on a level floor; the compiler simulates the fall and settlement. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
