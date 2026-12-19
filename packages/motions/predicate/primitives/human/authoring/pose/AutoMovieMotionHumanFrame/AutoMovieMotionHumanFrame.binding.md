# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.binding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a board's displayed sole frames at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile binding; the Motion compiler samples the prepared film.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.binding delegates the binding query to the frame compiler entry and computes no sole frame itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.binding declares: Reads a board's displayed sole frames at an action second through AutoMovieMotionFrameCompiler.compile binding by sampling the prepared film. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("binding and prepareBinding place staggered ankles on the carried board's front and rear pads") supplies a rotated board with front and rear binding surfaces and staggered entry ankles, calls binding at 0.5 s, checks the left and right frames lie on the board's transformed rear and front pad surfaces and match the prepared reader, and checks a missing board reports a participant finding while a board without binding sites fails with two errors.
