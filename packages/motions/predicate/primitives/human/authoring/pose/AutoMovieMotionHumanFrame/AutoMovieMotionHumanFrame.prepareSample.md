# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader of a target's frame with velocity, angular velocity and acceleration through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile sample for the target and delay; the Motion compiler samples the derivatives.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareSample returns the sample reader produced by AutoMovieMotionFrameCompiler.compile; no derivative or frame value is computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareSample declares: Prepares a reader of a target's frame with velocity, angular velocity and acceleration through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile sample for the target and delay; the Motion compiler samples the derivatives. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("trace commands prepared in a context", "A swipe puts the index pad on the screen", "A held tool"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") exercises this behavior through the public SDK and checks the compiled result.
