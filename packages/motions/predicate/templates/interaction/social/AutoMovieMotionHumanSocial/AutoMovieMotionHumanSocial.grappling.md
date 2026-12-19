# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.grappling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `initiator` and `receiver` of one authored grappling scene, each performing `grapple` with the same scene, lead side and result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledGrappling.ts#humanCoupledGrappling`, which builds literal role-action records and copies the authored scene parameters with the partner cast; no throw or posture is computed in the record, and the Motion compiler executes the declared grapple action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.grappling` keeps its promise: Motion template. It returns a mutual record casting `initiator` and `receiver` of one authored grappling scene, each performing `grapple` with the same scene, lead side and result. The SDK cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
