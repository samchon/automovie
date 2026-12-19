# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip; the compiler solves the downward point path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal edge point, tip point and from above overrides onto the authored params and calls Fencing.cut, computing no stab trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.stabOverhand: Composes an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip; the compiler solves the downward point path. The concrete case `weapon-knife-stab-overhand` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanMelee.stabOverhand` through the public motion composition.
