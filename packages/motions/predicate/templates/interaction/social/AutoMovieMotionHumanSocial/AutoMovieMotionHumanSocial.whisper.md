# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisper

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the kiss template's mouth approach, contact and parting with the region set to the partner's left ear and a two-second hold; `src/internal/coupled-choreography/humanSocialWhisper.ts#humanSocialWhisper` forwards the merged parameters to `AutoMovieMotionHumanTouch.kiss`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialWhisper` helper only spreads the literal region and hold into the params and calls `AutoMovieMotionHumanTouch.kiss`; the Motion compiler solves the lip placement, head lean and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.whisper: Motion template. It composes the kiss template's mouth approach, contact and parting with the region set to the partner's left ear and a two-second hold; `src/internal/coupled-choreography/humanSocialWhisper.ts#humanSocialWhisper` forwards the merged parameters to `AutoMovieMotionHumanTouch.kiss`. The feature case `social-whisper` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` has `a` stand and `whisper` to `b`, who stands 0.45 m ahead facing `a`. It requires `ready` to come no later than `relax`, and `a`'s mouth to meet `b`'s left ear within the shared site tolerance from `ready` to `relax`. It does not read the hold's length.
