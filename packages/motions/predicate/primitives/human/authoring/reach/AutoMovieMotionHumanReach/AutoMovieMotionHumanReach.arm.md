# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only wraps the caller's props as `reachArm`; no pose, inverse kinematics, path or reach test is stored in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.arm` keeps its promise: Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-arm-far-point-without-recourse) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
