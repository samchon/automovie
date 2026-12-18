# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the performer's resolved dominance record by using context.dominance when present and otherwise src/internal/human-performance-reading/resolveHumanDominance.ts#resolveHumanDominance with its right-hand fallback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.of reads a field or calls compiler-shared resolveHumanDominance, which only fills the right hand and same-side foot defaults; the same reader is used by the Motion compiler's side resolution.
