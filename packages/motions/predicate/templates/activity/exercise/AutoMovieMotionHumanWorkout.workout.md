# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.workout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the authored workout row, sending wall sits through wallSit and other rows through repeatStance with the selected STANDING_WORKOUT_ROWS entry and authored options, returning the prepared exercise.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

workout looks up cited STANDING_WORKOUT_ROWS data and wraps numerical step seconds with declareWorkoutSeconds into literal ranged variation records using WORKOUT_SCATTER and WORKOUT_SOURCE, then repeatStance compiles Phases.repeat support, optional carry and performLayered; the compiler solves the stance and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.workout declares: Runs the authored workout row, sending wall sits through wallSit and other rows through repeatStance with the selected STANDING_WORKOUT_ROWS entry and authored options, returning the prepared exercise. The public SDK feature cases in packages/motions/src/executable/cases/feature/exerciseFeatures.ts ("exercise", "workout", "dance") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
