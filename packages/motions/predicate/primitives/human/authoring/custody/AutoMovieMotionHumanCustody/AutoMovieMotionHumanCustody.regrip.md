# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a turn, shift, roll or hand-to-hand change of grip on a held prop; the Motion compiler solves the new grip and the prop's motion within the hand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the `custodyRegrip` operation with the props untouched.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("regrip twists the hand with the held prop by the stated angle ...") compiles twists of a held tool by 60 and -30 degrees about its tip. It checks that the evaluated wrist turns by each stated angle while the hand keeps its grip, and the refusal of a turn past the forearm's arc.
