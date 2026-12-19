# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop changing holder at one instant without moving a body; the Motion compiler applies the custody transfer at that instant.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTransfer` operation holding the given prop, holder and instant.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.transfer: Motion primitive. It declares a prop changing holder at one instant without moving a body; the Motion compiler applies the custody transfer at that instant. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody transfer keeps the prop, new holder and instant") exercises `AutoMovieMotionHumanCustody.transfer` directly and asserts that custody transfer keeps the prop, new holder and instant.
