# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToast.ts#humanSocialToast`, which only builds the literal role act records, partner mapping, optional window and glass prop selection; the Motion compiler later solves the meeting.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.toast` keeps its promise: Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
