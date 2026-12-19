# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a pinky promise as a fist-kind shared meeting using the high-five composition primitives, naming the action `pinkyPromise`; `src/internal/coupled-choreography/humanSocialPinkyPromise.ts#humanSocialPinkyPromise` delegates to `playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialPinkyPromise` helper only sets `kind: "fist"` and the action name before `src/internal/partner-contact/playHighFive.ts#playHighFive`; the Motion compiler solves the meeting and reach without any local calculation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.pinkyPromise` keeps its promise: Motion template. It plays one role of a pinky promise as a fist-kind shared meeting using the high-five composition primitives, naming the action `pinkyPromise`; `src/internal/coupled-choreography/humanSocialPinkyPromise.ts#humanSocialPinkyPromise` delegates to `playHighFive`. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
