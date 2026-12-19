# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a frame target's world frame reader at an action second by dispatching src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile at with the target and delay; the Motion compiler samples the frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareAt returns only the reader produced by AutoMovieMotionFrameCompiler.compile for the at query; evaluations occur in the compiler service, not in this primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareAt declares: Prepares a frame target's world frame reader at an action second by dispatching src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile at with the target and delay; the Motion compiler samples the frame. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") exercises this behavior through the public SDK and checks the compiled result.
