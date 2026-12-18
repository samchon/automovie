# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastOfFour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting four roles in paired `fistBump` toasts with optional shared point and per-role glasses; the record names `host`, `guest`, `third` and `fourth` and pairs their actions.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialToastOfFour.ts#humanSocialToastOfFour`, which builds only literal role-action records and partner/point/prop mapping from the params; no geometric or timing calculation is made here.
