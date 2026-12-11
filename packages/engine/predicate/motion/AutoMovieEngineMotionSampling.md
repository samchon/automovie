# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareQuietMotionNoise

## @evidence contracts/development/common.md#meaningful-documentation

The declaration gives the elapsed clock, the normalized sum and the caller's contact envelope.

## @evidence contracts/development/implementation.md#principled-implementation

The open signal and the finite quiet stand read the same seeded oscillators. The caller shapes the envelope at the start and end of its hold.

## @evidence contracts/development/implementation.md#efficient-algorithms

Bind the indexed frequencies and phases once. Each read sums the prepared oscillations, with no state carried between reads.
