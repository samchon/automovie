# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.hand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored side when named and otherwise the performer's dominant hand from AutoMovieMotionHumanDominance.of(context); the Motion compiler mirrors the limb accordingly.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.hand calls only AutoMovieMotionHumanDominance.of and a nullish selection on the authored side; it mirrors no pose and computes no motion value.
