# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls its private `declareHumanPress` builder, which maps the authored keys into `pressSites` contact records with the caller's timing and adds no pose, digit angle or distance calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("press drives the index tip down the key's dip on the key the arm brought it to and back up, and chord drives two tips down together, for any body") exercises two-key chord playback alongside single-key press on `m-average` and `f-small`. On HEAD, the test fails because `pressSites` is refused with a `motion.action` service error ("This part needs an additional pose or material solution.").
