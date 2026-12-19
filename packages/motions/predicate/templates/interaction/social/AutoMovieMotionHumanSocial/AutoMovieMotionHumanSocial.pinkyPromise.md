# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a pinky promise as a fist-kind shared meeting using the high-five composition primitives, naming the action `pinkyPromise`; `src/internal/coupled-choreography/humanSocialPinkyPromise.ts#humanSocialPinkyPromise` delegates to `playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialPinkyPromise` helper only sets `kind: "fist"` and the action name before `src/internal/partner-contact/playHighFive.ts#playHighFive`; the Motion compiler solves the meeting and reach without any local calculation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.pinkyPromise: Motion template. It plays one role of a pinky promise as a fist-kind shared meeting using the high-five composition primitives, naming the action `pinkyPromise`; `src/internal/coupled-choreography/humanSocialPinkyPromise.ts#humanSocialPinkyPromise` delegates to `playHighFive`. The feature case `social-pinkyPromise` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` and `b`, 0.6 m apart face to face, each stand and `pinkyPromise` the other with `AutoMovieMotionHumanChain.together`. It requires `a`'s `meet` to come no later than `a`'s `rebound`, `a`'s and `b`'s `meet` to fall on the same second, and both right `fist` sockets to meet within the shared site tolerance at `meet`, as the template meets the hands as a fist bump does.
