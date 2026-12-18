# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

Motion primitive for a strap or rope drawn taut between moving things. It tags the authored ends and route `line`.

It calls no function. No solver follows the endpoints to shape the line. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `line` movements.
