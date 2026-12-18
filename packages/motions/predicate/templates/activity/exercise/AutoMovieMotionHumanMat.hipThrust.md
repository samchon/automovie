# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a hip thrust set through thrustHips, which composes enter, thrust, lower and stood stances around AutoMovieMotionHumanBase.support and performLayered and returns the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hipThrust delegates to the exercise-floor hipThrust helper, which builds literal stance and key records from authored bench, angle, count and hold data, derives the lowered pitch from the authored angle and mat data, and compiles; the compiler resolves the bridge and foot contacts.
