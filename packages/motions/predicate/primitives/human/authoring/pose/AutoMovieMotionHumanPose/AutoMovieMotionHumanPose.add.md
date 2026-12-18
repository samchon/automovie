# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

Motion primitive for angles added over the body. The one-argument form returns the declaration `IAutoMovieMotionHumanPartAdd`. The context form returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from `packages/motions/src/internal/motion-compiler/composition/preparePoseAdd.ts#preparePoseAdd`, the compiler's kernel for the `add` operand. The method computes nothing.

That kernel reads the window from the clock, settles skill ranges and joint limits in `packages/motions/src/internal/motion-compiler/support/settleSupportJoints.ts#settleSupportJoints`, keys the window in `packages/motions/src/internal/motion-influence/humanInfluenceKeys.ts#humanInfluenceKeys` and bakes each bone with `packages/motions/src/internal/prepared-tracks/prepareHumanJointTrack.ts#prepareHumanJointTrack`.
