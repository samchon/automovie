# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

Motion primitive for a sheet falling through the shot's wind. It takes the still-air declaration and adds the authored wind.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter`, which builds a declaration. The plate receives no simulated wind or gusts. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements.
