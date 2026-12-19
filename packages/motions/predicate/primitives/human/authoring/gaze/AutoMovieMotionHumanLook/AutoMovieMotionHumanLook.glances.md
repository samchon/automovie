# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionGazeAlternation declaration by forwarding each turn to AutoMovieMotionHumanLook.groupGlances after naming the partner as addressee; the Motion compiler evaluates the gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.glances calls src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances, which holds cited look-duration and aside-direction data; only that declaration is assembled here and no solver runs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.glances declares: Builds an IAutoMovieMotionGazeAlternation with one span per turn and names the subject's partner as every turn's addressee through groupGlances. The public SDK test packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts ("glances names the partner as every turn's addressee through groupGlances") calls glances with a partner and turns, checks the result equals groupGlances on the same turns supplied that addressee, and checks the subject, turn spans and authored anchors match.
