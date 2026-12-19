# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyMove` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.move: Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody move keeps the prop, pose path, frame and lead hand") exercises `AutoMovieMotionHumanCustody.move` directly and asserts that custody move keeps the prop, pose path, frame and lead hand.
