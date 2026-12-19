# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.comfort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a comforting palm hold on a partner by merging the `HUMAN_TOUCH_SOCIAL_COMFORT` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialComfort.ts#humanSocialComfort` forwards the result to `AutoMovieMotionHumanTouch.touch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialComfort` helper only spreads the preset data (palm, hold kind, two-second hold) into the params and calls `AutoMovieMotionHumanTouch.touch`; the Motion compiler solves the reach and contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.comfort: Motion template. It composes a comforting palm hold on a partner by merging the `HUMAN_TOUCH_SOCIAL_COMFORT` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialComfort.ts#humanSocialComfort` forwards the result to `AutoMovieMotionHumanTouch.touch`. The concrete case `social-comfort` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` exercises `AutoMovieMotionHumanSocial.comfort` through the public motion composition.
