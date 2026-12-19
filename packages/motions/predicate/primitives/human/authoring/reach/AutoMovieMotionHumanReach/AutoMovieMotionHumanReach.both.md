# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and performs no computation, only tagging `props` with the `reachBoth` operation type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.both: Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` ("reach both keeps both arms and their shared stages") exercises `AutoMovieMotionHumanReach.both` directly and asserts that reach both keeps both arms and their shared stages.
