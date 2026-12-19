# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.myriapodTravel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a segmented body trail along a path with an authored leg wave; the compiler places segments and phases legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps each authored segment to a trail link and flattens its pairs into the stride record while forwarding the path run and stride settings, with no coordinates computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionInvertebrate.myriapodTravel: Returns an entity movement declaring a segmented body trail along a path with an authored leg wave; the compiler places segments and phases legs. The public SDK test `packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.test.ts` ("myriapodTravel follows its segments along the path with a stride cycle") exercises `AutoMovieMotionInvertebrate.myriapodTravel` directly and asserts that myriapodTravel follows its segments along the path with a stride cycle.
