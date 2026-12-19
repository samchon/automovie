# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.wormUndulation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a lateral travelling body wave for a nematode through the snake primitive; the compiler evaluates the wave.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to AutoMovieMotionSnake.serpentine with the authored undulation props, performing no wave sampling.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionInvertebrate.wormUndulation: Returns an entity movement declaring a lateral travelling body wave for a nematode through the snake primitive; the compiler evaluates the wave. The public SDK test `packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.test.ts` ("wormUndulation moves the chain as a travelling lateral wave") exercises `AutoMovieMotionInvertebrate.wormUndulation` directly and asserts that wormUndulation moves the chain as a travelling lateral wave.
