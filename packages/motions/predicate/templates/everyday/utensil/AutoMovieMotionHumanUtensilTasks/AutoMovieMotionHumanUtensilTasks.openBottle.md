# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openBottle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one hand steadying a bottle while the other turns the separate screw cap through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bottle stays in the steady hand during the cap turn and lift.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.openBottle: Motion template. It composes one hand steadying a bottle while the other turns the separate screw cap through authored loosened and lifted poses, two phases and an `opened` event, decisive at `opened`. The feature case `utensil-open-bottle` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, pick up an upright 0.22 m bottle from the bench beside the left hand and a 0.02 m cap from the bench beside the right hand by their `grip`s, and play `openBottle` in a course frame at (0.02, 1.07, 0.3) m, turning the cap a quarter open over 0.6 seconds and lifting it 0.04 m over 0.35. It requires `loosened` to come no later than `opened`, the cap's `base` site to meet the course frame's origin at `loosened`, the cap's `base` to rise from `loosened` to `opened` by at least the shared site tolerance, and each hand to grip its part at `opened`.
