# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props as the literal `custodyReceive` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.receive: Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody receive keeps the receiving site and meeting") exercises `AutoMovieMotionHumanCustody.receive` directly and asserts that custody receive keeps the receiving site and meeting.
