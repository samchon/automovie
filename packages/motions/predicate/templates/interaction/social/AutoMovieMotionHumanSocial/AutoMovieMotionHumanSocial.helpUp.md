# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helper` and `helped`, both performing `support` with declared four-stance sequences, contact sets, preferred get-up poses and events up to standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledHelpUp.ts#humanCoupledHelpUp`, which only selects literal stance durations from `STANCE_SECONDS`, contact records and authored pose references from `GET_UP_POSES` for each role; the Motion compiler solves the hands, bodies and support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.helpUp` keeps its promise: Motion template. It returns a mutual record casting `helper` and `helped`, both performing `support` with declared four-stance sequences, contact sets, preferred get-up poses and events up to standing. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
