# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

Motion primitive for footprints pressed by selected stances. It declares a `surface` movement whose `imprint` displacement names the source movement and the stance patches.

It calls nothing. No service projects the stance marks onto the ground. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `surface` movements.
