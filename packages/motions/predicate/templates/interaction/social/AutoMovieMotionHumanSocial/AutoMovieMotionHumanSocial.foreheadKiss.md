# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.foreheadKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a kiss on the partner's forehead by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `forehead`; the kiss helper declares the head approach, contact and part layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialForeheadKiss.ts#humanSocialForeheadKiss`, which only sets the literal `forehead` region and delegates to `AutoMovieMotionHumanTouch.kiss`. The Motion compiler computes the motion and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.foreheadKiss` keeps its promise: Motion template. It composes a kiss on the partner's forehead by forwarding the occurrence to `AutoMovieMotionHumanTouch.kiss` with the region fixed to `forehead`; the kiss helper declares the head approach, contact and part layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
