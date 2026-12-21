# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose an overhand knife stab with a point-down reverse grip through Fencing.cut at the point tip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanMelee.stabOverhand` delegates directly to `Fencing.cut` with `from: 'above'`, `handle: 'reverseGrip'`, `edge: 'point'` and `through: { x: 0, y: -1, z: 0 }`; reverse-grip orientation and downward strike kinematics belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-knife-stab-overhand` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` stabs overhand with a knife taken by its reverse grip in the right hand at a point 1 m ahead at chest height and requires the knife's point on that point at `stroke` with the hand still gripping it.
