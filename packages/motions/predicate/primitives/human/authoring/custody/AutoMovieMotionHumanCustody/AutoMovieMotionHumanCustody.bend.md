# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held hinged pole bending between a planted tip and the top hand's grip over an interval; the Motion compiler solves the pole's hinge bending and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyBend` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.bend` keeps its promise: Motion primitive. It declares a held hinged pole bending between a planted tip and the top hand's grip over an interval; the Motion compiler solves the pole's hinge bending and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
