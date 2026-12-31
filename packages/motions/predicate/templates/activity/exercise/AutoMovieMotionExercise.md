# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each named exercise is a row of authored positions, contacts and seconds. `exercise` hands the way into it to `AutoMovieMotionPassage.course`, the repetitions to `AutoMovieMotionPassage.repeat` and the way out to a second course. Placed hands go to `AutoMovieMotionGesture.gesture`, and loaded hands to `AutoMovieMotionGrip.closes` and `AutoMovieMotionClosing.close`.

`exerciseSet` writes each position of a pass at its authored delay after the one before, and the period as the declared sum of these delays. A foot that lifts in a pass gets one exception between two beats that the row names, which comes `every` pass of `reps`, so these exceptions are as many for any count. Kinematics writes them out pass by pass. `timed`, `beatsOf` and `armsOf` replace authored seconds, name beats and place palms. None of them reads a pose or looks for a support.

In `src/internal/exercise/LEG_EXERCISES.ts`, `skip` names the same toe support and hip rise for takeoff and first contact. For the toe pads alone, the skip keeps the standing place and holds both yaw and roll at zero. The original ten degrees of pitch either way let the foot rock over the width of the pad. These are components of one rotation vector. Letting yaw vary with pitch can tilt the edge even at zero roll. The apex leaves the hips free. The heel comes down as the hips sink to the absorbed pose. The row gives the two flight delays and the four ends of the heel and toe exclusions. `stanceOf` declares the mass over the bearing foot at the named poses. Kinematics supplies the flight, joint rates and contact path between them.

The group `seconds` and the instants `timing0` and so on bind each overridden name to the beat it changes. They belong to the clock of the act. Without an override they are absent.

The types require an `overlap` of every kind that repeats. Were it missing, `end` would name repetitions that are not there. The compiler reports that, and nothing here fills it in.

The cases in `src/templates/activity/exercise/AutoMovieMotionExercise.test.ts` guard these limits. "the clock of %i curls states each duration once, including a numbered exception" fails if the period or a position is summed again outside its declared delays. "each of %i walking lunges releases only the next moving foot" fails if a support is taken from anything but the row. "every exercise that repeats carries the overlap of its author, and one without it names no repetitions of its own" fails if a missing overlap is filled in, and "public moments of %i compact curls cannot swallow unused timing overrides" if a wrong override is dropped in silence.

- satisfied: true
