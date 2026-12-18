# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.mountainClimber

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs mountain climbers through set using the cited MAT_ROWS.mountainClimber row and the authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

mountainClimber delegates to set, which turns the mat row data and authored count, hold and stay into matStances declarations and a Terrain.support call; the compiler computes the alternating knee drives and the front support.
