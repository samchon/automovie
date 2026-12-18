# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Builds an IAutoMovieMotionGazeAlternation declaration with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening; the Motion compiler evaluates gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.groupGlances constructs span records from the caller's turns and the cited dwell table in place, calling no helper; the values are declaration data for the compiler rather than computed gaze poses.
