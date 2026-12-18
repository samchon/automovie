# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

Motion primitive for a fall from a gallop onto one side and the rise. It keys the side rest from the authored drop, holds it until the slide ends plus the authored stillness, passes the chest halfway through the rise and stands.

`src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.schedulePoses` resolves the drop relative to the start and the recovery relative to the end of the slide. The film compiler rejects the resulting `IAutoMovieMotionMovementLeggedPose` before fitting the impact.
