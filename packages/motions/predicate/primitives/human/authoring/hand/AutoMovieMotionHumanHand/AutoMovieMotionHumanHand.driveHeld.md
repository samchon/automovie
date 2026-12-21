# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one finger driving a held prop's hinge or slider between the named instants; the Motion compiler solves the digit and articulation path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `handDriveHeld` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"driveHeld turns the held scissors' thumb ring with the thumb on it and brings it back, the hand still holding and the wrist still, for any body"` in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` exercises `AutoMovieMotionHumanHand.driveHeld` on `m-average` and `f-small` through `AutoMovieCompiler.motion.prepare`.
