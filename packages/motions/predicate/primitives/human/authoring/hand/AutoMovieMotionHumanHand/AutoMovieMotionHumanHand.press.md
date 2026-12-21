# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one fingertip pressing a target with a travel and optional drive; the Motion compiler solves the digit stroke and optional target articulation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls its private `declareHumanPress` builder with one key entry; that builder only wraps the given digit, target, travel and drive into a `pressSites` contact list with the supplied instants.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("press drives the index tip down the key's dip on the key the arm brought it to and back up, and chord drives two tips down together, for any body") exercises single-key press and two-key chord playback on `m-average` and `f-small`. On HEAD, the test fails because `pressSites` is refused with a `motion.action` service error ("This part needs an additional pose or material solution.").
