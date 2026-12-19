# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.snip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held scissors' opening, dwell and closing by carrying the scissors and driving the thumb ring with a `handDriveHeld` operand at `opened`, `closing` and `snipped`, decisive at `snipped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanSnip.ts#prepareHumanSnip`, which builds only literal custody carry and hand-drive operands from the scissors, side and thumb ring, binding them to the precompiled `SNIP` template. The Motion compiler solves the thumb, ring and blade opening.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.snip: Motion template. It composes a held scissors' opening, dwell and closing by carrying the scissors and driving the thumb ring with a `handDriveHeld` operand at `opened`, `closing` and `snipped`, decisive at `snipped`. The feature case `utensil-snip` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` stages stock scissors held at their `fingerRing` in an average performer's right hand and plays `snip` with the thumb on `thumbRing`, opening over 0.3 seconds, dwelling 0.1 and closing over 0.3. It requires `opened`, `closing` and `snipped` in that order, the `thumbRing` site to move from the start of the film to `opened` by at least the shared site tolerance and to be back within it at `snipped`, the right hand to stay within the site tolerance from the start to `opened`, and the right hand to grip the scissors from the start of the film to its end.
