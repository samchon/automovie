# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.russianTwist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs Russian twists through set using the cited MAT_ROWS.russianTwist row and authored set options, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

russianTwist delegates to set, which maps the row data and options into matStances declarations before Terrain.support compiles; the compiler computes the trunk turns, clasped-hand pose and leaning seat contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.russianTwist declares: Runs Russian twists through set using the cited MAT_ROWS.russianTwist row and authored set options, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
