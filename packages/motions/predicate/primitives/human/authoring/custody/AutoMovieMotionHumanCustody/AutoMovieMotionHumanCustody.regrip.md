# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the `custodyRegrip` operation with the props untouched.
