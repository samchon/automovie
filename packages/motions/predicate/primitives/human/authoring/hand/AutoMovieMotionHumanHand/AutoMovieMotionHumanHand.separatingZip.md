# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares two hands joining or parting a separating zipper by pin and pull; the Motion compiler solves the two-hand timing and slider contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns only the `handSeparatingZip` declaration built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"separatingZip seats the pin its travel with one hand, then draws the pull its travel with the other, both pinches held to the finish, for any body"` in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` exercises `AutoMovieMotionHumanHand.separatingZip` on `m-average` and `f-small` through `AutoMovieCompiler.motion.prepare`.
