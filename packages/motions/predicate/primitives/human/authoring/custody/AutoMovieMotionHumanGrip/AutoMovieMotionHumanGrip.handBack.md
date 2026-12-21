# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `handBack` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("handBack lays the back of either open hand on the named own region from its arrival to its leaving, for any body") plays the right hand on the lower back and the left hand on the left hip for `m-average` and `f-small`. On HEAD, all four cases fail with a `motion.action` service refusal ("This part needs an additional pose or material solution.").
