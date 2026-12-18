# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns a result value wrapping an AutoMovieMotionHumanPerformance constructed from the supplied input and its compiled film playback, with warnings and errors exposed as findings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prepare constructs the performance, whose constructor calls AutoMovieMotionCompiler.film(input), and formats its errors and warnings into IAutoMovieResult; it plans nothing itself.
