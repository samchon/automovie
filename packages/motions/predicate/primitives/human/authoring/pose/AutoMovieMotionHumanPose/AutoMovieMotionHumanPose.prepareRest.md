# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of the root height where a posture rests on a support through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the rest query with the support props; the Motion compiler measures collider contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareRest calls AutoMovieMotionPoseCompiler.compile and returns its result or support finding without checking any collider distance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareRest gives the root height at which a posture rests on a support. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareRest reads the support height under the posture, ignores its root and follows the support frame") asserts the standing posture rests within 5 cm of its entered root height on a floor at 0, reads the same height when its root is raised 10 m, rests exactly 0.5 m higher on a support at 0.5 m, and that a support site on a missing entity is a failed result with a null value and findings.
