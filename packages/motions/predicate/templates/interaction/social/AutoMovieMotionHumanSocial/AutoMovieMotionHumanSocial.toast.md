# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToast.ts#humanSocialToast`, which only builds the literal role act records, partner mapping, optional window and glass prop selection; the Motion compiler later solves the meeting.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.toast: Motion template. It returns a mutual record casting `host` and `guest`, each performing `fistBump` with its named glass prop or mime and optional window; the record maps roles to actions and props. The feature case `social-toast-mimed` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` as host and `b` as guest, 0.6 m apart face to face, through the record without glasses, and plays each role's `fistBump` with `AutoMovieMotionHumanChain.together`. It requires `a`'s `meet` to come no later than `a`'s `rebound`, `a`'s and `b`'s `meet` to fall on the same second, and both right `fist` sockets to meet within the shared site tolerance at `meet`. No case plays a toast with held glasses or a window.
