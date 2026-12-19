# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares ordered finger poses and contacts in a `handSequence`; the Motion compiler interpolates digit angles and keeps the stated contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the given keys and holding prop inside the literal `handSequence` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.sequence` keeps its promise: Motion primitive. It declares ordered finger poses and contacts in a `handSequence`; the Motion compiler interpolates digit angles and keeps the stated contacts. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
