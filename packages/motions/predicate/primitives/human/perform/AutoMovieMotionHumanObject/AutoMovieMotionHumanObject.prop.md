# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

## @evidence ../../../../../src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

The primitive submits subject, placement and optional movement to `src/primitives/compiler/AutoMovieMotionObjectCompiler.ts#AutoMovieMotionObjectCompiler.stage` and binds the model immediately. The compiler resolves yaw once per placement plan. On binding it uses `src/internal/motion-compiler/film/readFilmPropModel.ts#readFilmPropModel` for contacts and shapes and rotates the local up axis of each contact to obtain the named point normal. The primitive returns the bound prop without sampling movement.
