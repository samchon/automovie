# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.pushUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a push-up set through the local set planner using the selected MAT_PUSH_UP_ROWS variant row and MAT_ROWS family, composing ordered stances around Terrain.support and returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

pushUp selects the cited variant row data and passes authored count, hold, stay and surface options to set, which builds matStances declarations and calls Terrain.support; the compiler solves the push-up lowering, variant posture and support transfers.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMat.pushUp declares: Runs a push-up set through the local set planner using the selected MAT_PUSH_UP_ROWS variant row and MAT_ROWS family, composing ordered stances around Terrain.support and returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/matFeatures.ts ("pushUp", "sidePlank", "mat-sun-salutation") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
