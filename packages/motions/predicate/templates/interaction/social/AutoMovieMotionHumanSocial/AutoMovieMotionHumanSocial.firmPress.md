# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.firmPress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a firm slow palm press on the partner by merging the `HUMAN_TOUCH_SOCIAL_FIRM_PRESS` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialFirmPress.ts#humanSocialFirmPress` forwards the result to `AutoMovieMotionHumanTouch.touch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialFirmPress` helper only spreads the preset (palm, press kind, press manner reference) into the params and calls `AutoMovieMotionHumanTouch.touch`; the Motion compiler solves the press motion and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.firmPress: Motion template. It composes a firm slow palm press on the partner by merging the `HUMAN_TOUCH_SOCIAL_FIRM_PRESS` preset into the touch parameters; `src/internal/coupled-choreography/humanSocialFirmPress.ts#humanSocialFirmPress` forwards the result to `AutoMovieMotionHumanTouch.touch`. The concrete case `social-firmPress` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` exercises `AutoMovieMotionHumanSocial.firmPress` through the public motion composition.
