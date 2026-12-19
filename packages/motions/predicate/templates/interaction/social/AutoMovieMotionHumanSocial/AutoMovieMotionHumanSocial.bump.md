# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.bump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialBump.ts#humanSocialBump`, which builds literal action records and role-to-subject mapping; it computes no time or position, leaving the Motion compiler to solve the fist bump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.bump` keeps its promise: Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
