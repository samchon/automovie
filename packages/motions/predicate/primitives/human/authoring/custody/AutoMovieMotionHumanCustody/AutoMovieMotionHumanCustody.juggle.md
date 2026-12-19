# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyJuggle` operation containing the pattern and props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.juggle: Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody juggle keeps the pattern, props and leading hand") exercises `AutoMovieMotionHumanCustody.juggle` directly and asserts that custody juggle keeps the pattern, props and leading hand.
