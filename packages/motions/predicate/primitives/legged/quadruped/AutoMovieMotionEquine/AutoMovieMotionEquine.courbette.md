# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

Motion primitive for the courbette. It alternates landed `rear` keys, whose rest-frame hoof places advance 0.35 m per authored leap, with airborne keys of tucked hind legs, then places all four hooves on the last landing.

`src/internal/equine-posture/turnEquineLimb.ts#turnEquineLimb` assigns the tuck in `src/internal/equine-posture/EQUINE_FOLDS.ts#EQUINE_FOLDS` to `src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS`. `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` dispatches to `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys`. Its `alternate` function advances the reaches at each landing before timing the `IAutoMovieMotionMovementLeggedPose` keys. The film compiler still refuses playback.
