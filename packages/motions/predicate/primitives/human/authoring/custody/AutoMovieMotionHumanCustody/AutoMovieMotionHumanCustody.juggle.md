# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyJuggle` operation containing the pattern and props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"give, receive, juggle, cradle, push, share and strike declare their custody operations"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.juggle` and admits it through `AutoMovieCompiler.motion.program`. Played juggling is exercised by feature case `juggling-two-balls-31` rather than this unit test.
