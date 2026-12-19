# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one finger driving a held prop's hinge or slider between the named instants; the Motion compiler solves the digit and articulation path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `handDriveHeld` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.driveHeld` keeps its promise: Motion primitive. It declares one finger driving a held prop's hinge or slider between the named instants; the Motion compiler solves the digit and articulation path. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
