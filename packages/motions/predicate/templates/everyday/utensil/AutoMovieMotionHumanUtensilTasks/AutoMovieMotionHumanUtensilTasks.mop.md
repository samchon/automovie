# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed mop's shared course with both shaft grips, optional initial reach approach and ready, far and recovered poses over stroke and recover phases, decisive at `pushed`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanMop.ts#prepareHumanMop`, which passes the grip sites and optional approach seconds to `prepareHumanCleaningStroke`; that helper emits literal custodyShare holders, approach/phase lengths, path poses and repeat-grip cuts bound to `CLEANING_STROKE`. The Motion compiler solves the mop, two hands and stance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.mop: Motion template. It composes a two-handed mop's shared course with both shaft grips, optional initial reach approach and ready, far and recovered poses over stroke and recover phases, decisive at `pushed`. The feature case `utensil-mop` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` stands a stock mop on its face 0.55 m ahead of an average performer, tipped back 35 degrees, and after a 0.3-second stand plays `mop` with a 0.6-second reach to its `upperGrip` and `lowerGrip`, pushing over 0.7 seconds to a far pose 0.3 m further on, tipped back 25 degrees, and recovering over 0.5 to the ready pose. It requires `stroke`, `pushed` and `recovered` in that order, the mop's `face` site to move along the floor from `stroke` to `pushed` by at least the shared site tolerance and to be back within that tolerance at `recovered`, and both hands to grip the mop at `recovered`.
