# src/audit/AutoMovieMotionHumanVerdictInspection.ts#AutoMovieMotionHumanVerdictInspection.readPreparedMotion

## @evidence contracts/development/common.md#meaningful-documentation

This reader selects prepared errors and warnings within the displayed window. Timed findings use film seconds from the start of the window and retain their world point. Untimed findings remain present.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reader visits preparation findings directly and requires no pose sampling. Full inspection uses the same mapping before adding its frame-based verdicts.
