# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held hinged pole bending between a planted tip and the top hand's grip over an interval; the Motion compiler solves the pole's hinge bending and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyBend` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.bend: Motion primitive. It declares a held hinged pole bending between a planted tip and the top hand's grip over an interval; the Motion compiler solves the pole's hinge bending and contact. The concrete case `custody-bend-pole` in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` exercises `AutoMovieMotionHumanCustody.bend` through the public motion composition.
