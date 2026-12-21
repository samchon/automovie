# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyGive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"give, receive, juggle, cradle, push, share and strike declare their custody operations"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.give` with a shared handover meeting and admits it through `AutoMovieCompiler.motion.program`. Played partner handover is not exercised by this unit test.
