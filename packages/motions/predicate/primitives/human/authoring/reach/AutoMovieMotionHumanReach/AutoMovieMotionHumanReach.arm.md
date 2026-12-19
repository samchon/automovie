# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only wraps the caller's props as `reachArm`; no pose, inverse kinematics, path or reach test is stored in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.arm: Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal. The public SDK test `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts` ("arm selects the named elbow preset for the same reach") exercises `AutoMovieMotionHumanReach.arm` directly and asserts that arm selects the named elbow preset for the same reach.
