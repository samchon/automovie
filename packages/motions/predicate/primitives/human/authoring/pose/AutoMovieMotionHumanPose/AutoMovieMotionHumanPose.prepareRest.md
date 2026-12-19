# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of the root height where a posture rests on a support through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the rest query with the support props; the Motion compiler measures collider contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareRest calls AutoMovieMotionPoseCompiler.compile and returns its result or support finding without checking any collider distance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareRest declares: Prepares the reader of the root height where a posture rests on a support through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the rest query with the support props; the Motion compiler measures collider contact. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
