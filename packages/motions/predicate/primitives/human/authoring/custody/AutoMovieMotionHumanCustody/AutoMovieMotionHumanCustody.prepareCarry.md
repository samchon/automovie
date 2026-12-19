# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCarry` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("prepareCarry keeps the held prop gripped and held over its window ...") compiles a carry of a held arrow. It checks the grip and the hold of the holding hand over the window, an added track that keeps the prop upright on request, and the refusal of a hand that holds another prop.
