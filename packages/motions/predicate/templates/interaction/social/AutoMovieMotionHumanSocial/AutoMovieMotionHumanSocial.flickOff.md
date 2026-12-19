# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.flickOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a single fingertip flick stroke on the partner by calling the touch template with fingertips, stroke kind, the flick manner preset and the flick duration; the touch helper builds the reach, repeat stroke and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialFlickOff.ts#humanSocialFlickOff`, which passes literal `MOTION_MANNER_PRESETS.flick` and `HUMAN_TOUCH_FLICK_SECONDS` data to `AutoMovieMotionHumanTouch.touch`. No stroke distance or timing is calculated here; the Motion compiler solves the flick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.flickOff: Motion template. It composes a single fingertip flick stroke on the partner by calling the touch template with fingertips, stroke kind, the flick manner preset and the flick duration; the touch helper builds the reach, repeat stroke and return layers. The feature case `social-flickOff` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` stand and `flickOff` the left shoulder of `b`, who stands 0.45 m ahead facing `a`. It requires `ready` to come no later than `relax`, and `a`'s right index tip to lie on `b`'s left shoulder within the 0.06 m site radius and a 0.01 m pad from `ready` to `relax`. It does not read the stroke's 0.151 s.
