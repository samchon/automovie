# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `strike` operation record without evaluating any strike position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.strike` keeps its promise: Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity. The namespace SDK cases in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms, reach-face-cover-forehead, reach-leg-sole-on-step) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
