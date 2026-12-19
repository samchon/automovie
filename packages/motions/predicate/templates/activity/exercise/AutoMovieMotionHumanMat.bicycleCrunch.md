# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.bicycleCrunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs bicycle crunches through set using the cited MAT_ROWS.bicycleCrunch row and authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

bicycleCrunch sends only the mat row data and options to set, which builds matStances declarations and a Terrain.support operation; the compiler resolves the alternating trunk turns, drawn knees and supine rest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.bicycleCrunch declares: Runs bicycle crunches through set using the cited MAT_ROWS.bicycleCrunch row and authored set options, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
