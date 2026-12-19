# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the parkour step-vault phases with the crossing primitive's palm and foot supports through to the far-side landing and stand; the compiler solves the supporting contacts and vault path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takes the clock and operation returned by AutoMovieMotionHumanCrossing.prepareVault and passes them to performLayered with the end renamed vaultStood, adding no vault computation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.parkourVault: Composes the parkour step-vault phases with the crossing primitive's palm and foot supports through to the far-side landing and stand; the compiler solves the supporting contacts and vault path. It promises a vault that bears on the obstacle, crosses it and stands beyond. The feature case `sport-step-vault` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` step-vaults a fixed bench lying across the path 0.6 m ahead and requires `palmBearing`, `stepBearing`, `throughLanded` and `vaultStood` in that order, the left hand in contact at `stepBearing`, the hips at least 0.6 m along the floor from the film start at `vaultStood`, and a standing end.
