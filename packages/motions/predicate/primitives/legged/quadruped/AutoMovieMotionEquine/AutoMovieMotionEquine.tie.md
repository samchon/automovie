# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

Motion primitive for tying a halter hitch. It declares a `hitch` movement whose passes follow the knot's order, one equal authored or cited pass after another from the start.

`src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.schedulePasses` assigns the pass intervals of the `IAutoMovieMotionMovementHitch` in order. `src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses the hitch before routing any rope.
