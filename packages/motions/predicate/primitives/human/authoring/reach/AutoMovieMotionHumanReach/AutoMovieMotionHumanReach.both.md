# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and performs no computation, only tagging `props` with the `reachBoth` operation type.
