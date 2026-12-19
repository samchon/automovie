# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.point

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns only the `reachPoint` operation record containing the caller's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.point` keeps its promise: Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target. The namespace SDK cases in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms, reach-face-cover-forehead, reach-leg-sole-on-step) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
