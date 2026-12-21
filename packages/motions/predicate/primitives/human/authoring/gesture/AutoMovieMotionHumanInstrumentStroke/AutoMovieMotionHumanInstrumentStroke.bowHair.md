# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The selected hand draws the hair between the frog and tip across the given string.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanInstrumentStroke.bowHair` returns one `{ type: "drawAcross", props }` literal binding `hairFrog`-to-`hairTip`, string site, sounding point, tilt, travel, clearance and `forearmLevel` elbow rule without solving bow geometry or arm pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The selected hand draws the hair between the frog and tip across the given string. The public SDK test "bowHair draws the held bow's hair across the string by the hair it takes, for a down and an up bow and any body", in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts`, sets the scene with `AutoMovieArchetypeViolin` and `AutoMovieArchetypeInstrument.createViolinBow` props. The violin is fixed and the bow is held in the right hand. The test plays `bowHair` with `AutoMovieMotionHumanCustody.prepareCarry` of the bow, a down bow taking the hair from 0.18 to 0.42 m and an up bow taking it back, on `m-average` and `f-small`.

Each case requires:

- `contact` comes before `lift`;
- from `contact` to `lift`, the bow's `hairFrog` travels the hair taken, 0.24 m, within `AutoMovieGeometryFilmToleranceOperations.FILM_SITE`;
- the right hand grips the bow at both instants;
- the bounds every motion keeps, and the same poses from two plays.

The test fails at HEAD. Every case is refused with `groups[0][1]: the compiler has no service for "drawAcross" yet` (#5396).

The test does not measure where the hair meets the string (the sounding point), the hair's tilt, the clearance before `contact` and after `lift`, or which way the bow moves.
