# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.fistBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a fist bump at chest height by combining the shared meeting, reach/arm and hand shape primitives through the high-five family; `src/internal/coupled-choreography/humanSocialFistBump.ts#humanSocialFistBump` sets the meeting kind to the fist variant and delegates to `src/internal/partner-contact/playHighFive.ts#playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialFistBump` helper only adds `kind: "fist"` and the `fistBump` action name before `playHighFive`, which builds a declaration through `Meeting.share`, `Reach` and `performMutual`. The Motion compiler solves the shared contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.fistBump` keeps its promise: Motion template. It plays one role of a fist bump at chest height by combining the shared meeting, reach/arm and hand shape primitives through the high-five family; `src/internal/coupled-choreography/humanSocialFistBump.ts#humanSocialFistBump` sets the meeting kind to the fist variant and delegates to `src/internal/partner-contact/playHighFive.ts#playHighFive`. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
