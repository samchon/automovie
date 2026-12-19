# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCarry` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.prepareCarry: Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody prepareCarry keeps the prop, holding sides and interval") exercises `AutoMovieMotionHumanCustody.prepareCarry` directly and asserts that custody prepareCarry keeps the prop, holding sides and interval.
