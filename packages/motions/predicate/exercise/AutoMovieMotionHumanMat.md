# src/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust

## @evidence contracts/development/common.md#meaningful-documentation

A standing performer selects a bench edge, the lowered trunk angle in degrees, the number of repetitions and the durations in seconds. A bearing upper back and two flat feet support the repetitions before the performer stands.

## @evidence contracts/development/implementation.md#principled-implementation

The support-sequence owner fits the two stance keys around the same bench point. At extension the torso continues through the thighs and the shanks drop to the planted soles. The mat repeater uses the author's lower key, extension and recovery timings.

## @evidence contracts/development/implementation.md#efficient-algorithms

Build the requested support sequence from the two keyed shapes. Prepare the contacts and joint trajectory on one clock, then sample the prepared body by time.
