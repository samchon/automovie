# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToast.ts#humanSocialToast`, which only builds the literal role act records, partner mapping, optional window and glass prop selection; the Motion compiler later solves the meeting.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.toast: Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props. The public SDK test `packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.test.ts` ("social toastOfFour casts four roles in two clinking pairs") exercises `AutoMovieMotionHumanSocial.toast` directly and asserts that social toastOfFour casts four roles in two clinking pairs.
