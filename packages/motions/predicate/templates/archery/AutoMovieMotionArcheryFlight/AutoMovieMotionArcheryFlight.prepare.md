# src/templates/archery/AutoMovieMotionArcheryFlight.ts#AutoMovieMotionArcheryFlight.prepare

## @evidence ../../../../src/templates/archery/AutoMovieMotionArcheryFlight.ts#AutoMovieMotionArcheryFlight.prepare

Motion template for an arrow's flight. The end of the flight window is resolved by `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure` from start and duration. Paths are under `packages/motions/src/`. It fills the caller's launch with defaults (no length, the arrow embed depth of `primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.EMBED`, no roll) and the film end at start plus duration, then returns `primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick`, a declaration of a rigid shaft movement with its targets and ground plane. The path and the strike are computed by the movement compiler, `internal/motion-compiler/movement/prepareMovements.ts#prepareMovements`.
