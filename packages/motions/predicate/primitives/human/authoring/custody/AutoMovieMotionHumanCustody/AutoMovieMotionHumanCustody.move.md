# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyMove` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("move carries the held prop through its keyed poses ...") compiles a held tool keyed from where it is entered to two different displaced poses. It checks that the evaluated prop starts at its entered place and ends at each keyed place, that the lead hand grips it from the start, and the refusal of keeping upright a pose stated from another frame.
