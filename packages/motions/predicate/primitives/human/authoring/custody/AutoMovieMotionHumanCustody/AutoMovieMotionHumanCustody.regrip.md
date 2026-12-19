# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the `custodyRegrip` operation with the props untouched.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.regrip: Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody regrip keeps the hand and regrip move") exercises `AutoMovieMotionHumanCustody.regrip` directly and asserts that custody regrip keeps the hand and regrip move.
