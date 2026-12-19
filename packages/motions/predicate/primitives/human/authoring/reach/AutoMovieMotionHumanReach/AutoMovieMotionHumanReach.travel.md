# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply spreads the provided limb, effector and target fields beside the literal `type: "effector"` tag.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.travel: Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures. The public SDK test `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` ("draws a strike tangent within the region radius, at the centre without variation and refusing bad manner") exercises `AutoMovieMotionHumanReach.travel` directly and asserts that draws a strike tangent within the region radius, at the centre without variation and refusing bad manner.
