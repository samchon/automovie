# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props as the literal `custodyReceive` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("receive closes the free hand on the offered prop's site at the meeting ...") compiles the receiver's half of a hand-over of a glass bar. It checks a grip and a hold from the contact with a `taken` event, the closing hand moving from afar onto the bar, a withdrawal stopping short of the meeting by the published setback with no grip, a decline leaving the hand where it was, and the refusals of an undeclared site and of a hand that is already full.
