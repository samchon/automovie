# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachWrap.ts#declareHumanReachWrap`, which chooses the chest region from the side and returns a literal `reachArm` declaration with a `keep` rule; it calculates no position, path or gap.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.wrap: Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner. The concrete case `reach-wrap-from-behind` in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` exercises `AutoMovieMotionHumanReach.wrap` through the public motion composition.
