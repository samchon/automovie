# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a leg's stages off the ground while the other leg keeps its support; the Motion compiler solves the leg pose, knee bend and support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only wraps the given props as the `reachLeg` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.leg moves a leg through its stages while the other leg keeps its support, and brings it back. The case `reach-leg-sole-on-step` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` exercises this through `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on `m-average` after a stand. On HEAD, the case fails with a `motion.action` service refusal on `reachLeg` ("This part needs an additional pose or material solution.").
