# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.hand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored side when named and otherwise the performer's dominant hand from AutoMovieMotionHumanDominance.of(context); the Motion compiler mirrors the limb accordingly.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.hand calls only AutoMovieMotionHumanDominance.of and a nullish selection on the authored side; it mirrors no pose and computes no motion value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanDominance.hand declares which hand is dominant for a context unless an explicit side is named. The public SDK tests "reads a left-hander's hand and foot, and keeps a named side" and "reads a partner's dominance through the partner's reader" in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts check the left-hander, partner and explicit-side outcomes.
