# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.openPalmReturn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open palm reaching a target, holding and returning by the same way, with an optional partner clasp and pump; the Motion compiler fits the arm, palm and clasp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns only the `reachOpenPalmReturn` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.openPalmReturn` keeps its promise: Motion primitive. It declares an open palm reaching a target, holding and returning by the same way, with an optional partner clasp and pump; the Motion compiler fits the arm, palm and clasp. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-open-palm-and-return) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
