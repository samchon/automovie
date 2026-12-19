# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `reachThread` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.thread` keeps its promise: Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms, reach-face-cover-forehead, reach-leg-sole-on-step) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
