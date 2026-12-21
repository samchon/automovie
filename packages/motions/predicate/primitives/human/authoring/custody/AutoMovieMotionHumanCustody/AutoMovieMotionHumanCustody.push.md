# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carrier pushed, pulled or dragged by handles with resistance, optional path and instants; the Motion compiler solves the hands, lean and carrier travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the literal `custodyPush` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"give, receive, juggle, cradle, push, share and strike declare their custody operations"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.push` and admits it through `AutoMovieCompiler.motion.program`. Played cart pushing is not exercised by this unit test.
