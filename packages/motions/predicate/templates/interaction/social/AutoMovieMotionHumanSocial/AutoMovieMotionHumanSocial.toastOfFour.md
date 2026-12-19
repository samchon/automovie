# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastOfFour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting four roles in paired `fistBump` toasts with optional shared point and per-role glasses; the record names `host`, `guest`, `third` and `fourth` and pairs their actions.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToastOfFour.ts#humanSocialToastOfFour`, which builds only literal role-action records and partner/point/prop mapping from the params; no geometric or timing calculation is made here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.toastOfFour: Motion template. It returns a mutual record casting four roles in paired `fistBump` toasts with optional shared point and per-role glasses; the record names `host`, `guest`, `third` and `fourth` and pairs their actions. The feature case `social-toast-of-four-at` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` as host and `b` as guest, 0.6 m apart face to face, and `c` as third and `d` as fourth beside them 0.6 m along −X. It passes the world point (−0.3, 1.2, 0.3) as `at` and no glasses, and plays each role's `fistBump` with `AutoMovieMotionHumanChain.together`. It requires `b`'s, `c`'s and `d`'s `meet` to fall on `a`'s within the film's refinement tolerance, and each performer's right `fist` socket to meet that world point within the shared site tolerance at that performer's `meet`. No case plays held glasses.
