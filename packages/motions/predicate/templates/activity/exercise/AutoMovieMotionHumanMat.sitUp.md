# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sitUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs sit-ups through set using the cited MAT_ROWS.sitUp row and authored set options, composing the movement around Terrain.support and returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sitUp delegates to set, where matStances and Terrain.support only turn the row data, count, hold and stay into stance and support declarations; the compiler computes the trunk rise, rest and planted foot contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.sitUp declares: Runs sit-ups through set using the cited MAT_ROWS.sitUp row and authored set options, composing the movement around Terrain.support and returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
