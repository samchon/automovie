# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The selected hand draws the hair between the frog and tip across the given string.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanInstrumentStroke.bowHair` returns one `{ type: "drawAcross", props }` literal binding `hairFrog`-to-`hairTip`, string site, sounding point, tilt, travel, clearance and `forearmLevel` elbow rule without solving bow geometry or arm pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts` ("bowHair draws the held bow's hair across the string by the hair it takes, for a down and an up bow and any body") plays down-bow and up-bow strokes on `m-average` and `f-small`. On HEAD, all four cases fail with a `motion.action` service refusal on `drawAcross` ("This part needs an additional pose or material solution.").
