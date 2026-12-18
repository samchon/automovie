# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

## @evidence ../../../../../src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

The placement declaration passed to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile` selects the body binder through `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery`. The primitive supplies the body to this plan and returns the reader of IPlaced records. The compiler binds the profile in `src/internal/collider-placement/prepareHumanColliderPlacement.ts#prepareHumanColliderPlacement` and indexes the neutral segments in `src/internal/collider-placement/prepareHumanColliderPlacementPlace.ts#prepareHumanColliderPlacementPlace`. Only that reader transforms available bones.
