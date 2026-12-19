# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a thumb and index buttoning or zipping a fastener with `pinched` and `fastened` events; the Motion compiler solves the grip and slider travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the `handFasten` operation carrying the props verbatim.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.fasten: Motion primitive. It declares a thumb and index buttoning or zipping a fastener with `pinched` and `fastened` events; the Motion compiler solves the grip and slider travel. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand fasten keeps the hand, fastener, direction and instants") exercises `AutoMovieMotionHumanHand.fasten` directly and asserts that hand fasten keeps the hand, fastener, direction and instants.
