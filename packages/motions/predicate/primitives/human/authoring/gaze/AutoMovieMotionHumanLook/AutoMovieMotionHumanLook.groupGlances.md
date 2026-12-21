# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Builds an IAutoMovieMotionGazeAlternation declaration with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening; the Motion compiler evaluates gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.groupGlances constructs span records from the caller's turns and the cited dwell table in place, calling no helper; the values are declaration data for the compiler rather than computed gaze poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two tests in `packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts` exercise `AutoMovieMotionHumanLook.groupGlances`: `"groupGlances has speakers look at the addressee and listeners at the speaker"` (passing) verifies turn target assignment, and `"glances and groupGlances turn each person's eyes to the face they look at as a turn opens, the speaker's to the addressee and the listener's to the speaker, for any body"` currently fails during planning with `Error: Expected one track for b.`.
