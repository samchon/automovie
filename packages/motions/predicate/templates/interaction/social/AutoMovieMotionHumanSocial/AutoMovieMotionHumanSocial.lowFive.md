# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lowFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a low five at hip height by setting the meeting kind to the low variant and composing the shared palm contact, responder strike and hand shape through the high-five family; `src/internal/coupled-choreography/humanSocialLowFive.ts#humanSocialLowFive` calls `playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialLowFive` helper only supplies `kind: "low"` and the action name before `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the declaration. The Motion compiler computes the meeting place, strike and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.lowFive` keeps its promise: Motion template. It plays one role of a low five at hip height by setting the meeting kind to the low variant and composing the shared palm contact, responder strike and hand shape through the high-five family; `src/internal/coupled-choreography/humanSocialLowFive.ts#humanSocialLowFive` calls `playHighFive`. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
