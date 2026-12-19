# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.cheekKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a kiss on the partner's left cheek by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `cheekLeft`; the kiss helper builds the mouth approach and parting layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialCheekKiss.ts#humanSocialCheekKiss`, which adds only the literal `cheekLeft` region to the context params and delegates to `AutoMovieMotionHumanTouch.kiss`. The Motion compiler solves the motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.cheekKiss` keeps its promise: Motion template. It composes a kiss on the partner's left cheek by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `cheekLeft`; the kiss helper builds the mouth approach and parting layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
