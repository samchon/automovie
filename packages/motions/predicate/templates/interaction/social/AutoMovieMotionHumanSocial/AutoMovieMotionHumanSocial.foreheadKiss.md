# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.foreheadKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a kiss on the partner's forehead by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `forehead`; the kiss helper declares the head approach, contact and part layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialForeheadKiss.ts#humanSocialForeheadKiss`, which only sets the literal `forehead` region and delegates to `AutoMovieMotionHumanTouch.kiss`. The Motion compiler computes the motion and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.foreheadKiss: Motion template. It composes a kiss on the partner's forehead by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `forehead`; the kiss helper declares the head approach, contact and part layers. The feature case `social-foreheadKiss` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` stand and `foreheadKiss` `b`, who stands 0.45 m ahead facing `a`. It requires `ready` to come no later than `relax`, and `a`'s mouth to meet `b`'s forehead within the shared site tolerance from `ready` to `relax`.
