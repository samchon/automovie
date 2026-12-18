# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

Motion primitive for a ball, barrel or wheel released onto a plane. It declares a `rigid` body with a `round` shape of the authored radius, gyration and optional axis, on the authored surface.

It calls nothing. Slip, friction and the `rolling` and `rest` cues remain unresolved. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements.
