# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledSupportWalk.ts#humanCoupledSupportWalk`, which constructs literal role-action records and partner/side mappings; no walking position or timing is computed here, leaving the Motion compiler to prepare the walk.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.supportWalk: Motion template. It returns a mutual record casting `helped`, `helper` and `second`, the helped performing `supportedWalk` and the helpers `supportingWalk` on their sides with an optional shared duration; the record maps each role's action parameters. The feature case `social-support-walk` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` as helped, `b` as helper 0.5 m on `a`'s left and `c` as second 0.5 m on `a`'s right, all facing +Z, through the record with no parameters. It plays `a`'s `supportedWalk` and `b`'s and `c`'s `supportingWalk` with `AutoMovieMotionHumanChain.together`, and requires each performer's `drape` to come no later than that performer's `walk`. It does not read the holds, the walking pace or the 2 s duration.
