# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledSupportWalk.ts#humanCoupledSupportWalk`, which constructs literal role-action records and partner/side mappings; no walking position or timing is computed here, leaving the Motion compiler to prepare the walk.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.supportWalk` keeps its promise: Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
