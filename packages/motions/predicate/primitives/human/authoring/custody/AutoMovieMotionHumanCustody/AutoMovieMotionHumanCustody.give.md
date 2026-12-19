# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyGive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("give brings the held prop to the meeting by the contact ...") compiles a hand-over of a held tool to a partner. It checks that the giving hand's grip surface reaches the meeting point by the contact and stays there until the release, that the grip ends and no hold remains after a transfer, that a withdrawal keeps the grip and the hold, and the refusals of an empty hand and of a meeting the performer plays no role in.
