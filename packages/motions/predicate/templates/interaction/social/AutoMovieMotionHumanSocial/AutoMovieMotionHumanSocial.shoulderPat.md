# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes two palm pats on a partner's shoulder by merging the `HUMAN_TOUCH_SOCIAL_SHOULDER_PAT` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialShoulderPat.ts#humanSocialShoulderPat` forwards the result to `AutoMovieMotionHumanTouch.touch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialShoulderPat` helper only spreads the preset data into the params and calls `AutoMovieMotionHumanTouch.touch`; the preset builder holds count and kind data, and the Motion compiler solves the pats.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.shoulderPat: Motion template. It composes two palm pats on a partner's shoulder by merging the `HUMAN_TOUCH_SOCIAL_SHOULDER_PAT` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialShoulderPat.ts#humanSocialShoulderPat` forwards the result to `AutoMovieMotionHumanTouch.touch`. The feature case `social-shoulderPat` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` stand and `shoulderPat` the left shoulder of `b`, who stands 0.45 m ahead facing `a`. It requires `ready` to come no later than `relax`, and `a`'s right palm to meet `b`'s left shoulder within the shared site tolerance from `ready` to `relax`. It does not count the two pats.
