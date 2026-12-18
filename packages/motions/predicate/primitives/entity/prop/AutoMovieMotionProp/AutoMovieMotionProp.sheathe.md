# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

Motion primitive for a blade seated in its carrier. It declares a `mate` movement with a `socket` seat naming the carrier, the blade and the authored sheath parameters.

It calls nothing. The two sheets yield no seating transform or drawing line. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `mate` movements.
