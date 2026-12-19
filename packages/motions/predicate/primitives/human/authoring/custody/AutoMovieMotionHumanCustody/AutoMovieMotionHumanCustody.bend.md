# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held hinged pole bending between a planted tip and the top hand's grip over an interval; the Motion compiler solves the pole's hinge bending and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyBend` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` plays the cases of `packages/motions/src/executable/cases/feature/custodyFeatures.ts`. In `custody-bend-pole` a performer takes a jointed vaulting pole by its top grip and bends it on a tip planted closer than the pole is long. The case checks that the tip stays on its plant, the top grip stays in the right hand's grip socket and the grip stays closed from the bend to the film's end, with every motion bound kept. `custody-bend-pole-beyond-its-length` checks the refusal on `plant` of a plant farther away than the pole reaches.
