# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.thumbWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialThumbWrestle.ts#humanSocialThumbWrestle`, which builds only the literal action record, partner mapping and pump count; the Motion compiler computes the clasp and pumps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.thumbWrestle` keeps its promise: Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
