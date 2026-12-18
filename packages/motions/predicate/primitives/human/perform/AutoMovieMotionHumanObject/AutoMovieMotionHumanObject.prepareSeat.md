# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

## @evidence ../../../../../src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

The primitive selects a carrier and optional seat id through `src/primitives/compiler/AutoMovieMotionObjectCompiler.ts#AutoMovieMotionObjectCompiler.seat` and immediately binds the model. The compiler selects the first matching seat and projects its stated support and mount data. An absent seat leaves those fields undefined. This operation neither fits a sitter nor checks reach.
