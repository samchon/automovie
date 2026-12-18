# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a repeated standing bodyweight exercise through standingExercise, which selects the authored exercise bout builder and composes its support contacts, phases and optional balance into a layered action, returning the prepared repetitions.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

standingExercise reads the cited STANDING_EXERCISE_TEMPI row and BOUTS builder, maps authored depth, side, count, tempo and surface into literal stance, key and phase declarations, applies declareEverydayBalance and compiles through performLayered; the compiler solves every repetition and cue.
