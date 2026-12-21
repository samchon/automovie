# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionGazeAlternation declaration by forwarding each turn to AutoMovieMotionHumanLook.groupGlances after naming the partner as addressee; the Motion compiler evaluates the gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.glances calls src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances, which holds cited look-duration and aside-direction data; only that declaration is assembled here and no solver runs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two tests in `packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts` exercise `AutoMovieMotionHumanLook.glances`: `"glances names the partner as every turn's addressee through groupGlances"` (passing) verifies addressee binding, and `"glances and groupGlances turn each person's eyes to the face they look at as a turn opens, the speaker's to the addressee and the listener's to the speaker, for any body"` currently fails during planning with `Error: Expected one track for b.`.
