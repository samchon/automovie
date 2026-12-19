# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyGive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.give` keeps its promise: Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
