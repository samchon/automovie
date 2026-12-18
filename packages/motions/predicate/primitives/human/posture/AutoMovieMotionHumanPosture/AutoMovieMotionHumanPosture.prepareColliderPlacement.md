# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

## @evidence ../../../../../src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

The placement query of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` takes the body and returns a reader of IPlaced records. The compiler selects `src/internal/collider-placement/prepareHumanColliderPlacement.ts#prepareHumanColliderPlacement` to bind the profile with `src/internal/collider-placement/prepareHumanColliderPlacementPlace.ts#prepareHumanColliderPlacementPlace`. That service indexes the neutral segments and places only the ones whose bones are present. The primitive supplies no bone transforms.