# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

Motion primitive for a body carried off its feet. The one-argument form returns the declaration `IAutoMovieMotionHumanPartPoseKeys` with `channels: ["root"]`. The context form returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from `packages/motions/src/internal/motion-compiler/composition/preparePoseRoot.ts#preparePoseRoot`, a compiler kernel that restates each rigid key as a posture key (entry posture, key position, velocity, time, and the key rotation's angles by `packages/motions/src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles`) and calls `packages/motions/src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys`, which places, times and fits the path.

The method computes nothing.
