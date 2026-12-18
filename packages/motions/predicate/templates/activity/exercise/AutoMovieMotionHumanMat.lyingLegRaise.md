# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.lyingLegRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs lying leg raises through set using the cited MAT_ROWS.lyingLegRaise row and the authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

lyingLegRaise delegates to set and Terrain.support, where matStances builds literal stance records from the row and options; the compiler computes the supine leg raises, knee bend and floor contacts without hidden calculation here.
