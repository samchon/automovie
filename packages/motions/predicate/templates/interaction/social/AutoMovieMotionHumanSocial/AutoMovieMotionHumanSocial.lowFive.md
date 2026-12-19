# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lowFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a low five at hip height by setting the meeting kind to the low variant and composing the shared palm contact, responder strike and hand shape through the high-five family; `src/internal/coupled-choreography/humanSocialLowFive.ts#humanSocialLowFive` calls `playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialLowFive` helper only supplies `kind: "low"` and the action name before `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the declaration. The Motion compiler computes the meeting place, strike and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.lowFive: Motion template. It plays one role of a low five at hip height by setting the meeting kind to the low variant and composing the shared palm contact, responder strike and hand shape through the high-five family; `src/internal/coupled-choreography/humanSocialLowFive.ts#humanSocialLowFive` calls `playHighFive`. The feature case `social-lowFive` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` and `b`, 0.6 m apart face to face, each stand and `lowFive` the other with `AutoMovieMotionHumanChain.together`. It requires `a`'s `meet` to come no later than `a`'s `rebound`, `a`'s and `b`'s `meet` to fall on the same second, and both right `palm` sockets to meet within the shared site tolerance at `meet`. It does not read the hip height or which palm faces up.
