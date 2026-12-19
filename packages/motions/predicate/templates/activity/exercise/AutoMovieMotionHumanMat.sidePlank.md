# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sidePlank

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Holds a side plank through planned using the front family, the side stance list from matStances.side and the authored side hold, returning the prepared exercise.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sidePlank declares the matStances side list, enter and leave stances for each side and the bearing side, or the dominant hand rule when it is absent, through planned and Terrain.support; the compiler picks the side as the action is entered and resolves the turn onto one arm, stacked feet and return to the front support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.sidePlank declares: Holds a side plank through planned using the front family, the side stance list from matStances.side and the authored side hold, returning the prepared exercise. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
