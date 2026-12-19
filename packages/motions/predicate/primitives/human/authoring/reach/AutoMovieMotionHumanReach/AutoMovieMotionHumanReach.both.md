# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and performs no computation, only tagging `props` with the `reachBoth` operation type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.both` keeps its promise: Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm. The namespace SDK cases in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms, reach-face-cover-forehead, reach-leg-sole-on-step) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
