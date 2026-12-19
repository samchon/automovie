# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisper

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the kiss template's mouth approach, contact and parting with the region set to the partner's left ear and a two-second hold; `src/internal/coupled-choreography/humanSocialWhisper.ts#humanSocialWhisper` forwards the merged parameters to `AutoMovieMotionHumanTouch.kiss`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialWhisper` helper only spreads the literal region and hold into the params and calls `AutoMovieMotionHumanTouch.kiss`; the Motion compiler solves the lip placement, head lean and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.whisper` keeps its promise: Motion template. It composes the kiss template's mouth approach, contact and parting with the region set to the partner's left ear and a two-second hold; `src/internal/coupled-choreography/humanSocialWhisper.ts#humanSocialWhisper` forwards the merged parameters to `AutoMovieMotionHumanTouch.kiss`. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
