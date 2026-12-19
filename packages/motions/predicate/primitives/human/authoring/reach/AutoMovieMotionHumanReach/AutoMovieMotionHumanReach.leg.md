# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a leg's stages off the ground while the other leg keeps its support; the Motion compiler solves the leg pose, knee bend and support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only wraps the given props as the `reachLeg` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.leg` keeps its promise: Motion primitive. It declares a leg's stages off the ground while the other leg keeps its support; the Motion compiler solves the leg pose, knee bend and support. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-leg-sole-on-step) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
