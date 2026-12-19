# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the `custodyRegrip` operation with the props untouched.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.regrip` keeps its promise: Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
