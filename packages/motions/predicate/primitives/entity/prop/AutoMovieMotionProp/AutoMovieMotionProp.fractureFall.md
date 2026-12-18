# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

Motion primitive for a break whose pieces drop from rest. It adds the authored floor as a level plane and sets the last film second.

It calls the private builders `broken` and `level` in the same file, both declarations. The pieces have no resolved fall, landing or slide. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements today.
