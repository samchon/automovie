# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `pressSites` operation holding contacts, default side and instants for pressing one or more targets; the Motion compiler solves hand placement and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and tags the supplied props directly as `pressSites`, computing nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("pressSites carries the hand over each key in order and presses it, the arm moving between them, for any body") plays multi-key presses on `m-average` and `f-small`. On HEAD, both cases fail with a `motion.phase` service refusal on `phases[0].length` ("The phase has no matching timing evidence.").
