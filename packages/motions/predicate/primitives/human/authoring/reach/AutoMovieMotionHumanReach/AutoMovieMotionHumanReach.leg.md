# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a leg's stages off the ground while the other leg keeps its support; the Motion compiler solves the leg pose, knee bend and support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only wraps the given props as the `reachLeg` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.leg moves a leg through its stages while the other leg keeps its support, and brings it back. The case `reach-leg-sole-on-step` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on the `m-average` body after a stand. It requires three things:

- the right sole lies within 1 cm of a step ahead of and above the foot at `hold`;
- the right foot ends within 1 cm of where it started;
- the play keeps the bounds every motion keeps.

The case fails until #5404 is resolved. The sole misses the step by 114 mm, and the stepping foot jumps, skates and turns 89 degrees.
