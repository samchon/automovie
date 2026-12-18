# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

Motion primitive for tying a halter hitch. It declares a `hitch` movement whose passes follow the knot's order, one equal authored or cited pass after another from the start.

The pass intervals of the `IAutoMovieMotionMovementHitch` follow the start in order, each lasting the authored pass time. `src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses the hitch before routing any rope.
