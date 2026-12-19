# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.snip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held scissors' opening, dwell and closing by carrying the scissors and driving the thumb ring with a `handDriveHeld` operand at `opened`, `closing` and `snipped`, decisive at `snipped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanSnip.ts#prepareHumanSnip`, which builds only literal custody carry and hand-drive operands from the scissors, side and thumb ring, binding them to the precompiled `SNIP` template. The Motion compiler solves the thumb, ring and blade opening.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.snip: Motion template. It composes a held scissors' opening, dwell and closing by carrying the scissors and driving the thumb ring with a `handDriveHeld` operand at `opened`, `closing` and `snipped`, decisive at `snipped`. The concrete case `utensil-snip` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` exercises `AutoMovieMotionHumanUtensilTasks.snip` through the public motion composition.
