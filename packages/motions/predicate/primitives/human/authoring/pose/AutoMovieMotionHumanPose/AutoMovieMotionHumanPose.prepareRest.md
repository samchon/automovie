# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the reader of the root height where a posture rests on a support through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the rest query with the support props; the Motion compiler measures collider contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareRest calls AutoMovieMotionPoseCompiler.compile and returns its result or support finding without checking any collider distance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareRest declares: Prepares the reader of the root height where a posture rests on a support through AutoMovieMotionPoseCompiler.compile for the rest query with the support props, measuring collider contact. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareRest reads the support height under the posture and follows the support frame") calls prepareRest with world supports at 0 and 0.5 m, checks the returned height ignores the posture's authored root y, rises by the support offset and repeats exactly, and checks a missing support site returns a failed result with null value and errors.
