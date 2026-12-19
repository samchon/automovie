# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.grappling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `initiator` and `receiver` of one authored grappling scene, each performing `grapple` with the same scene, lead side and result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledGrappling.ts#humanCoupledGrappling`, which builds literal role-action records and copies the authored scene parameters with the partner cast; no throw or posture is computed in the record, and the Motion compiler executes the declared grapple action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.grappling: Motion template. It returns a mutual record casting `initiator` and `receiver` of one authored grappling scene, each performing `grapple` with the same scene, lead side and result. The feature case `grappling-stage-seoi-nage` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` casts `a` as initiator and `b` as receiver, on marks 1 m apart, through the record with the scene `{ kind: "seoiNage", outcome: "complete" }`, and plays each role's `AutoMovieMotionHumanGrappling.grapple` with `AutoMovieMotionHumanChain.together`. It requires each actor's `accent` to come no later than that actor's `settled`. It does not read the turn, the dip or the receiver's settle on the back.
