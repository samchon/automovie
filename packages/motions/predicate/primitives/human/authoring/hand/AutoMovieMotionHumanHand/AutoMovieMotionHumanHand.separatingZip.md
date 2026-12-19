# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares two hands joining or parting a separating zipper by pin and pull; the Motion compiler solves the two-hand timing and slider contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns only the `handSeparatingZip` declaration built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.separatingZip: Motion primitive. It declares two hands joining or parting a separating zipper by pin and pull; the Motion compiler solves the two-hand timing and slider contacts. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand separatingZip keeps the two sliders and retainer sites") exercises `AutoMovieMotionHumanHand.separatingZip` directly and asserts that hand separatingZip keeps the two sliders and retainer sites.
