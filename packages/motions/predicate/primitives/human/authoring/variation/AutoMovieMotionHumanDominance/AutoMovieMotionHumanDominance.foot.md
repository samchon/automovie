# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.foot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored foot side when named and otherwise the performer's dominant foot from AutoMovieMotionHumanDominance.of(context); the Motion compiler applies the resulting side.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.foot reads of(context) and falls back through the authored argument, with no foot geometry, timing or contact computation.
