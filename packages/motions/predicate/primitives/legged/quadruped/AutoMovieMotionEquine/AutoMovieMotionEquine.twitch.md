# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

Motion primitive for skin twitching under a touch. It stands through the authored duration and declares one twitch at the touch, with the study's mean offset and rise when none is given.

The default offsets are midpoints of fixed study ranges. `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.schedulePoses` resolves the end of the standing interval. Film playback refuses the `IAutoMovieMotionMovementLeggedPose` before deforming the skin.
