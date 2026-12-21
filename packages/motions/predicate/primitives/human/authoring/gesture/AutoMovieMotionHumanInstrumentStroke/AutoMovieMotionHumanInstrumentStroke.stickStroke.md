# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The held striking face rises to a specified height, meets the playing surface and rebounds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanInstrumentStroke.stickStroke` builds only the four-phase (`raise`, `ready`, `contact1`, `recover`) clock with proportional `raised` target and `reachArm` stages for the held stick `face`; transport durations, impact contact and rebound kinematics are solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts` ("stickStroke raises the held stick's face to the stated height, meets the surface and raises it again, for either hand, a varied height and any body") plays high, low and varied-height stick strokes for both hands on `m-average` and `f-small`. On HEAD, every case fails with a `motion.phase` service refusal on `phases[0].length` ("The phase has no matching timing evidence.").
