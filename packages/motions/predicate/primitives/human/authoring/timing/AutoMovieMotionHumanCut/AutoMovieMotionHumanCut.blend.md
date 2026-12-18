# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.blend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the named blend's default seconds through src/internal/action-cuts/readHumanCutBlendSeconds.ts#readHumanCutBlendSeconds, which selects the cut.<name> value from HUMAN_DEFAULT_ENTRIES.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCut.blend calls readHumanCutBlendSeconds, a direct lookup in the authored defaults table with no calculation or motion evaluation.
