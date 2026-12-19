# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.crunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs crunches through set using the cited MAT_ROWS.crunch row and the authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

crunch hands the mat row and authored options to set, which builds literal stance descriptions with matStances and calls Terrain.support to compile; the compiler resolves the supine foot placement, shoulder curl and rest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.crunch declares: Runs crunches through set using the cited MAT_ROWS.crunch row and the authored set options, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
