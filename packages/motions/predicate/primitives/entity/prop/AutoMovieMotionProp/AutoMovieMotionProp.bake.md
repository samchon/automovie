# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

## @evidence ../../../../../src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

Motion primitive for a released ball running into loose targets on a playing surface. It declares a `rigid` movement with the fixed surface, the moving ball, the targets and the floor, ending the authored duration after the release.

Despite its name it bakes nothing: it calls its nested `placed`, which maps a deck body into a rigid body declaration, and `level`. The finish request to `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure` resolves the end from release and duration. Collision times remain unknown. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements.
