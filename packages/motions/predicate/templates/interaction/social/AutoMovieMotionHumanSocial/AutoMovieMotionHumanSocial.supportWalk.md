# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledSupportWalk.ts#humanCoupledSupportWalk`, which constructs literal role-action records and partner/side mappings; no walking position or timing is computed here, leaving the Motion compiler to prepare the walk.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.supportWalk: Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters. The public SDK test `packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.test.ts` ("social supportWalk casts the helped and both helpers") exercises `AutoMovieMotionHumanSocial.supportWalk` directly and asserts that social supportWalk casts the helped and both helpers.
