# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a thumb and index buttoning or zipping a fastener with `pinched` and `fastened` events; the Motion compiler solves the grip and slider travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the `handFasten` operation carrying the props verbatim.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"fasten pinches the button and carries it its stroke through the opening, or draws the zip's pull its stroke, either way, with the hand on it, for any body"` in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` exercises `AutoMovieMotionHumanHand.fasten` on `m-average` and `f-small` through `AutoMovieCompiler.motion.prepare`.
