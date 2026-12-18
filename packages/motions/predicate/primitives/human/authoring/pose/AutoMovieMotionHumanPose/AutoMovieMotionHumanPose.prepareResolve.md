# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

The resolve query passed to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile` has no performer data. The primitive binds the context and optional base to the resulting plan. In `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` the compiler prepares `src/internal/body-kinematics/prepareResolveHumanPosture.ts#prepareResolveHumanPosture` for that body. Its services `src/internal/body-kinematics/prepareAssembleHumanPosture.ts#prepareAssembleHumanPosture` and `src/internal/body-kinematics/prepareFitHumanPosture.ts#prepareFitHumanPosture` assemble the joints and fit the goals. The compiled reader returns the pose before the display clamp and planted refit.
