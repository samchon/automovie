# src/primitives/human/perform/AutoMovieMotionHumanContinuation.ts#AutoMovieMotionHumanContinuation.compile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Compiles a replacement continuation on the prepared film through src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.film(input).continue with the saved source second, retained outer groups and suffix composition, returning the compiler outcome.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanContinuation.compile dispatches to the public compiler film continuation service and returns its source reader, branch reader and join second or findings unchanged; it computes no replacement motion itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanContinuation.compile declares: Compiles a replacement continuation on the prepared film through src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.film(input).continue with the saved source second, retained outer groups and suffix composition, returning the compiler outcome. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
