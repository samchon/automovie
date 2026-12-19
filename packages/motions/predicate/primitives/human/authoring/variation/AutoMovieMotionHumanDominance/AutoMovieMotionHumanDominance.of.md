# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the performer's resolved dominance record by using context.dominance when present and otherwise src/internal/human-performance-reading/resolveHumanDominance.ts#resolveHumanDominance with its right-hand fallback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.of reads a field or calls compiler-shared resolveHumanDominance, which only fills the right hand and same-side foot defaults; the same reader is used by the Motion compiler's side resolution.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanDominance.of declares the dominant hand and foot of a performer context, defaulting an unnamed limb to the right and honoring a stated side. The public SDK test "defaults an unnamed limb to the right on a context built outside a performance" in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts checks the returned hand and foot through the public SDK.
