# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props as the literal `custodyReceive` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.receive` keeps its promise: Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
