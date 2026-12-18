# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed mop's shared course with both shaft grips, optional initial reach approach and ready, far and recovered poses over stroke and recover phases, decisive at `pushed`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanMop.ts#prepareHumanMop`, which passes the grip sites and optional approach seconds to `prepareHumanCleaningStroke`; that helper emits literal custodyShare holders, approach/phase lengths, path poses and repeat-grip cuts bound to `CLEANING_STROKE`. The Motion compiler solves the mop, two hands and stance.
