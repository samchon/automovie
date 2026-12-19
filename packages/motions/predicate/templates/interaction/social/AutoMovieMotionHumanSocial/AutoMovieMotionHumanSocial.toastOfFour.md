# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastOfFour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting four roles in paired `fistBump` toasts with optional shared point and per-role glasses; the record names `host`, `guest`, `third` and `fourth` and pairs their actions.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToastOfFour.ts#humanSocialToastOfFour`, which builds only literal role-action records and partner/point/prop mapping from the params; no geometric or timing calculation is made here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.toastOfFour` keeps its promise: Motion template. It returns a mutual record casting four roles in paired `fistBump` toasts with optional shared point and per-role glasses; the record names `host`, `guest`, `third` and `fourth` and pairs their actions. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
