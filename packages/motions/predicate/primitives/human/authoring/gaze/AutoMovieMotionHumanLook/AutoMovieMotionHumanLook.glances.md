# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionGazeAlternation declaration by forwarding each turn to AutoMovieMotionHumanLook.groupGlances after naming the partner as addressee; the Motion compiler evaluates the gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.glances calls src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances, which holds cited look-duration and aside-direction data; only that declaration is assembled here and no solver runs.
