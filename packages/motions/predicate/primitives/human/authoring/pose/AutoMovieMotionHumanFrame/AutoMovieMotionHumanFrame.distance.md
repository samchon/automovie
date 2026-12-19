# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.distance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a stature, hand or arm share to metres through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile distance on the occurrence; the Motion compiler reads the entered body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.distance sends the measure and share to the frame compiler's distance query and returns its scalar unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.distance declares: Converts a stature, hand or arm share to metres through AutoMovieMotionFrameCompiler.compile distance on the occurrence; the Motion compiler reads the entered body. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("distance and armOffset scale body lengths and mirror the lateral offset by side") calls distance on a fixture body, checks stature at share 1 equals body.measure.stature and halves with share, checks arm and hand lengths stay positive, and checks doubling each share doubles its measured length.
