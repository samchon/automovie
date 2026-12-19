# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachWrap.ts#declareHumanReachWrap`, which chooses the chest region from the side and returns a literal `reachArm` declaration with a `keep` rule; it calculates no position, path or gap.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.wrap` keeps its promise: Motion primitive. It declares one arm wrapping a partner from behind, its palm on the same-side chest while the arm keeps clear; the Motion compiler fits the reach and the clearance behind the partner. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-wrap-from-behind) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
