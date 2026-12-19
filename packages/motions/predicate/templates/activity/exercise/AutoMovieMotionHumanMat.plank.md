# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Holds a straight-arm plank through planned using the front family and matStances.still stance list, returning the prepared hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

plank passes the authored hold and stay options to planned together with the matStances front hold declaration, which wraps enter and leave stances and calls Terrain.support; no plank fit or timing is calculated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.plank declares: Holds a straight-arm plank through planned using the front family and matStances.still stance list, returning the prepared hold. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
