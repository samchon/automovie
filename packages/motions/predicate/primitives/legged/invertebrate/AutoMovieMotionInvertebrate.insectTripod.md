# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectTripod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an alternating insect tripod stride over three leg pairs; the compiler phases the six feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to alternate, which writes duty, lag and opposition values into a literal stride travel, without evaluating foot timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionInvertebrate.insectTripod: Returns an entity movement declaring an alternating insect tripod stride over three leg pairs; the compiler phases the six feet. The public SDK test `packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.test.ts` ("insectTripod publishes a stride cycle with alternating tripod footfalls") exercises `AutoMovieMotionInvertebrate.insectTripod` directly and asserts that insectTripod publishes a stride cycle with alternating tripod footfalls.
