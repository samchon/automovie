# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares ordered finger poses and contacts in a `handSequence`; the Motion compiler interpolates digit angles and keeps the stated contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the given keys and holding prop inside the literal `handSequence` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.sequence: Motion primitive. It declares ordered finger poses and contacts in a `handSequence`; the Motion compiler interpolates digit angles and keeps the stated contacts. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand sequence keeps the ordered poses and contact times") exercises `AutoMovieMotionHumanHand.sequence` directly and asserts that hand sequence keeps the ordered poses and contact times.
