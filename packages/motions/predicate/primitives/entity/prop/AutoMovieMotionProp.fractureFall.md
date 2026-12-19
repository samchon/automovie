# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a prop breaking at a cue and its pieces falling to rest on a level floor; the compiler simulates the fall and settlement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the break and level support plane literal records from authored fields and the fragment end time, without computing piece poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.fractureFall: Returns a rigid movement declaring a prop breaking at a cue and its pieces falling to rest on a level floor; the compiler simulates the fall and settlement. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("fractureFall drops every piece onto the level floor") exercises `AutoMovieMotionProp.fractureFall` directly and asserts that fractureFall drops every piece onto the level floor.
