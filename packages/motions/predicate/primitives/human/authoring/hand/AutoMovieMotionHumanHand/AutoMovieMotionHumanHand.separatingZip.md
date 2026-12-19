# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares two hands joining or parting a separating zipper by pin and pull; the Motion compiler solves the two-hand timing and slider contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns only the `handSeparatingZip` declaration built from props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.separatingZip` keeps its promise: Motion primitive. It declares two hands joining or parting a separating zipper by pin and pull; the Motion compiler solves the two-hand timing and slider contacts. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
