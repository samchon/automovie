# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares ordered finger poses and contacts in a `handSequence`; the Motion compiler interpolates digit angles and keeps the stated contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the given keys and holding prop inside the literal `handSequence` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.sequence moves the digits through ordered keys and back. The public SDK test "sequence moves the digits through their keys, each stated digit at its angles and the others keeping theirs, and back to where they began, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts`, plays `m-average` and `f-small`. On phases `leave` 0.2 s, `curl`, `point` and `rest` 0.5 s each, the right hand keys:

- the index at flexion [60, 70, 30] at `curl`;
- the index at [0, 0, 0] with the middle finger at [60, 70, 30] at `point`;
- back at `rest`.

The test requires, within `AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE`:

- at `curl`, the index proximal at 60° and intermediate at 70°;
- at `point`, the index proximal at 0°, the middle proximal at 60° and intermediate at 70°;
- at the end of the film, both proximal joints back at their film-start angles.

Every case passes at HEAD for both bodies.

The test does not measure the distal joints, spread, the thumb, keyed contacts, a held prop, or the left hand.
