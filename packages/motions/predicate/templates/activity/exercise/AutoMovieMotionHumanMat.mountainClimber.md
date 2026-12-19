# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.mountainClimber

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs mountain climbers through set using the cited MAT_ROWS.mountainClimber row and the authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

mountainClimber delegates to set, which turns the mat row data and authored count, hold and stay into matStances declarations and a Terrain.support call; the compiler computes the alternating knee drives and the front support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.mountainClimber declares: Runs mountain climbers through set using the cited MAT_ROWS.mountainClimber row and the authored set options, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
