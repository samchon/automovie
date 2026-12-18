# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only wraps the caller's props as `reachArm`; no pose, inverse kinematics, path or reach test is stored in the primitive.
