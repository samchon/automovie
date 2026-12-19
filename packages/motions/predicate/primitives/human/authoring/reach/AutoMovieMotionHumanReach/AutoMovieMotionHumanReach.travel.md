# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply spreads the provided limb, effector and target fields beside the literal `type: "effector"` tag.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.travel` keeps its promise: Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
