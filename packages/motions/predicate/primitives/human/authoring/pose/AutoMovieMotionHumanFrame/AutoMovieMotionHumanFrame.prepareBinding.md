# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBinding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the board sole-frame reader at action-local seconds through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bindings for the named board; the Motion compiler prepares the displayed readings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareBinding forwards the board prop to the frame compiler's bindings query and returns the compiler reader without computing sole frames.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareBinding declares: Prepares the board sole-frame reader at action-local seconds through AutoMovieMotionFrameCompiler.compile bindings for the named board, preparing the displayed readings. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("binding and prepareBinding place staggered ankles on the carried board's front and rear pads") prepares the reader for a rotated board with front and rear binding surfaces, checks evaluation at 0.5 s equals the direct binding result and places left and right sole frames on the transformed rear and front pads, and checks a missing board reports a participant finding while a board without binding sites fails with two errors.
