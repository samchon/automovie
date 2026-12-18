# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

The primitive separates the live ITrajectory sample from the fixed window. It declares the latter to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile`. The trajectory branch of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` selects the refinement tolerance and step and keeps marks and breaks. Binding the sampler lets `src/internal/posture-curves/sampling/prepareHumanSampledTrajectory.ts#prepareHumanSampledTrajectory` choose knots and return the seconds-to-vector reader. The primitive never invokes a sample.
