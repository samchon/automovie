# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.flickOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a single fingertip flick stroke on the partner by calling the touch template with fingertips, stroke kind, the flick manner preset and the flick duration; the touch helper builds the reach, repeat stroke and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialFlickOff.ts#humanSocialFlickOff`, which passes literal `MOTION_MANNER_PRESETS.flick` and `HUMAN_TOUCH_FLICK_SECONDS` data to `AutoMovieMotionHumanTouch.touch`. No stroke distance or timing is calculated here; the Motion compiler solves the flick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.flickOff` keeps its promise: Motion template. It composes a single fingertip flick stroke on the partner by calling the touch template with fingertips, stroke kind, the flick manner preset and the flick duration; the touch helper builds the reach, repeat stroke and return layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
