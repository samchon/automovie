# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one finger driving a held prop's hinge or slider between the named instants; the Motion compiler solves the digit and articulation path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `handDriveHeld` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.driveHeld: Motion primitive. It declares one finger driving a held prop's hinge or slider between the named instants; the Motion compiler solves the digit and articulation path. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand driveHeld keeps the held prop, digit joint and interval") exercises `AutoMovieMotionHumanHand.driveHeld` directly and asserts that hand driveHeld keeps the held prop, digit joint and interval.
