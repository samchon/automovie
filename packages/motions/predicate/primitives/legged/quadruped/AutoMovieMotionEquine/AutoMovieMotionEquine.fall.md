# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

Motion primitive for a fall from a gallop onto one side and the rise. It keys the side rest from the authored drop, holds it until the slide ends plus the authored stillness, passes the chest halfway through the rise and stands.

The keys state the drop as the start plus the drop time and the recovery relative to the end of the slide, from the primitive's own parameters. The film compiler rejects the resulting `IAutoMovieMotionMovementLeggedPose` before fitting the impact.
