# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a screenplay target as a frame target: the context overload delegates to src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile for the target query, while the declared overload builds declareHumanTargetFrame and an optional root-facing between alias.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.of calls either AutoMovieMotionFrameCompiler.compile or src/internal/reference-frames/declareHumanTargetFrame.ts#declareHumanTargetFrame; the declaration builder only names the region, site, prop or point target and the optional between frame, leaving all reading and placement to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.of declares: Returns a screenplay target as a frame target: the context overload delegates to src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile for the target query, while the declared overload builds declareHumanTargetFrame and an optional The public SDK test test/src/fixtures/e2e-template-sdk/test_sdk_motion_author.ts ("reach", "press", "release") exercises this behavior through the public SDK and checks the compiled result.
