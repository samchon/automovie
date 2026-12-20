# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a finger-only `handShape` with the named shape, optional curl and window; the Motion compiler solves the digit angles and checks clearances.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `{ type: "handShape", props }` record unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.shape holds a named hand shape over a window and then lets it go. The public SDK test "shape holds the named shape over its window, a fist closing the index nearer the wrist than a flat hand and a curl nearer still, and lets it go, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small`. On phases `form` 0.3 s, `held` 0.6 s and `relax` 0.5 s, the right hand takes `flat` with curl 0, `fist` with curl 0, and `flat` with curl 30, from `form` to `relax`.

The test requires:

- at the end of the film, the right index's proximal flexion is back at its film-start angle, within `AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE`;
- at `held`, the fist brings the index's last joint nearer the wrist than the flat hand does, by more than `AutoMovieGeometryFilmToleranceOperations.FILM_SITE`;
- at `held`, curl 30 brings it nearer than curl 0 does, by the same margin.

Every case passes at HEAD for both bodies.

The test does not measure the other named shapes, the left hand, each digit's angles against the shape's own figures, or the shape's speed of forming.
