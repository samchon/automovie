# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `reachOverHead` operation with the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.overHead` keeps its promise: Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path. The namespace SDK cases in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms, reach-face-cover-forehead, reach-leg-sole-on-step) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
