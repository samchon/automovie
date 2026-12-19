# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `handBack` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanGrip.handBack` keeps its promise: Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
