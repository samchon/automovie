# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.hand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored side when named and otherwise the performer's dominant hand from AutoMovieMotionHumanDominance.of(context); the Motion compiler mirrors the limb accordingly.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.hand calls only AutoMovieMotionHumanDominance.of and a nullish selection on the authored side; it mirrors no pose and computes no motion value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDominance.hand declares: Returns the authored side when named and otherwise the performer's dominant hand from AutoMovieMotionHumanDominance.of(context); the Motion compiler mirrors the limb accordingly. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
