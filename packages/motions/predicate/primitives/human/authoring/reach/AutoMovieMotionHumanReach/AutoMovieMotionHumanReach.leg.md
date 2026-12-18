# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a leg's stages off the ground while the other leg keeps its support; the Motion compiler solves the leg pose, knee bend and support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only wraps the given props as the `reachLeg` operation.
