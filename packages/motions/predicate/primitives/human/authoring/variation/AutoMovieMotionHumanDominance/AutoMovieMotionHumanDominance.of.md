# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the dominance record the performance resolved onto the context or partner reader; the primitive reads that field and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.of returns context.dominance. Every context and partner reader carries the performer's resolved dominance, so the primitive holds no fallback side.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDominance.of declares the dominant hand and foot of a performer context. The public SDK test "reads a left-hander's hand and foot, and keeps a named side" in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts reads a left-hander's hand and foot through of, and "reads a partner's dominance through the partner's reader" reads a partner's own.
