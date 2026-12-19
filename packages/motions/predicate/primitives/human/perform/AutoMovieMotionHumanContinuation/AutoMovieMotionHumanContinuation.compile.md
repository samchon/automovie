# src/primitives/human/perform/AutoMovieMotionHumanContinuation.ts#AutoMovieMotionHumanContinuation.compile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Compiles a replacement continuation on the prepared film through src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.film(input).continue with the saved source second, retained outer groups and suffix composition, returning the compiler outcome.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanContinuation.compile dispatches to the public compiler film continuation service and returns its source reader, branch reader and join second or findings unchanged; it computes no replacement motion itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanContinuation.compile rebuilds a take with a replacement after complete leading action groups. The public SDK tests 'keeps every source frame before the join and plays the replacement after it' and 'refuses a join without a head, a tail, a replacement or a valid saved second and keeps the source' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanContinuation.test.ts verify the join second, retained prefix poses, replacement schedule and refusals at the retainedParts, sourceTime and suffix paths while the source reader remains available.
