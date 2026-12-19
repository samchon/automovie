# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Builds an IAutoMovieMotionGazeAlternation declaration with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening; the Motion compiler evaluates gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.groupGlances constructs span records from the caller's turns and the cited dwell table in place, calling no helper; the values are declaration data for the compiler rather than computed gaze poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.groupGlances declares: Builds an IAutoMovieMotionGazeAlternation declaration with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening; the Motion compiler evaluates gaze. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
