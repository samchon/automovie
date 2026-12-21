# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the receiver's half of a hand-over, the taking site and stages after the take; the Motion compiler solves the meeting contact and new custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props as the literal `custodyReceive` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"give, receive, juggle, cradle, push, share and strike declare their custody operations"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.receive` with a shared handover meeting and admits it through `AutoMovieCompiler.motion.program`. Played partner handover is not exercised by this unit test.
