# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.cheekKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a kiss on the partner's left cheek by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `cheekLeft`; the kiss helper builds the mouth approach and parting layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialCheekKiss.ts#humanSocialCheekKiss`, which adds only the literal `cheekLeft` region to the context params and delegates to `AutoMovieMotionHumanTouch.kiss`. The Motion compiler solves the motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.cheekKiss: Motion template. It composes a kiss on the partner's left cheek by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `cheekLeft`; the kiss helper builds the mouth approach and parting layers. The feature case `social-cheekKiss` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` stand and `cheekKiss` `b`, who stands 0.45 m ahead facing `a`. It requires `ready` to come no later than `relax`, and `a`'s mouth to meet `b`'s left cheek within the shared site tolerance from `ready` to `relax`.
