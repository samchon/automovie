# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults the authored from field to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without cutting motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.cut: Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact. The feature case `weapon-fencing-cut` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` cuts from above with a sword taken in the right hand at a point 1 m ahead at chest height, and requires `strokeStart`, `stroke` and `strokeEnd` in that order, the sword's edge on that point at `stroke` and lower there than at `strokeStart`, and the hand still gripping the sword at `stroke`.
