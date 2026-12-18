# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

Motion primitive for one buck or a run of crow hops. It alternates `buck` keys of the negated authored pitch with stands, spreading their shares evenly over the hold.

`src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` accepts the buck and stand pair. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` uses `alternate` to negate the pitch and distribute the keys through the hold. A single buck lands at its midpoint. The resulting `IAutoMovieMotionMovementLeggedPose` has no playback service.
