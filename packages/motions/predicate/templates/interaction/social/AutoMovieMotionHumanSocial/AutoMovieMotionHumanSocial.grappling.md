# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.grappling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `initiator` and `receiver` of one authored grappling scene, each performing `grapple` with the same scene, lead side and result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledGrappling.ts#humanCoupledGrappling`, which builds literal role-action records and copies the authored scene parameters with the partner cast; no throw or posture is computed in the record, and the Motion compiler executes the declared grapple action.
