# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one hand steadying a jar with a custody carry while the other turns the separate lid through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The jar remains in the steady hand while the other hand follows the lid poses.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.openJar: Motion template. It composes one hand steadying a jar with a custody carry while the other turns the separate lid through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`. The feature case `utensil-open-jar` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, pick up an upright 0.11 m jar from the bench beside the left hand and a 0.02 m lid from the bench beside the right hand by their `grip`s, and play `openJar` in a course frame at (0.02, 1.07, 0.3) m, turning the lid a quarter open over 0.6 seconds and lifting it 0.04 m over 0.35. It requires `loosened` to come no later than `opened`, the lid's `base` site to meet the course frame's origin at `loosened`, the lid's `base` to rise from `loosened` to `opened` by at least the shared site tolerance, and each hand to grip its part at `opened`.
