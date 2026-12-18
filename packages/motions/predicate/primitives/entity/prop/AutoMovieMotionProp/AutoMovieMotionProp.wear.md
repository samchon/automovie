# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

Motion primitive for armor or clothing riding a body segment. It declares a `mate` with a `segment` seat of the authored piece and bone.

It calls nothing. No attachment follows the bone or closes fingers on the hand. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `mate` movements.
