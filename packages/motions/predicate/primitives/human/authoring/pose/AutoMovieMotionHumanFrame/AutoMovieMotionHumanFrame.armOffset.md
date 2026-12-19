# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the arm-relative landmark vector from src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile armOffset query for the chosen side, share and radius; the Motion compiler scales it on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.armOffset calls AutoMovieMotionFrameCompiler.compile with the authored arm-offset arguments and returns its result without local arithmetic on the skeleton.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.armOffset declares: Returns the arm-relative landmark vector from src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile armOffset query for the chosen side, share and radius; the Motion compiler scales it on the body. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
