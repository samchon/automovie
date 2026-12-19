# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a support contact for a foot at the entry, naming the side and optional ball bearing point as a support effector that the Motion compiler resolves for the entered stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal support contact record with the foot effector and returns it; it calls no helper and reads no body, placement or pose state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.entryContact declares: It declares a support contact for a foot at the entry, naming the side and optional ball bearing point as a support effector that the Motion compiler resolves for the entered stance. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
