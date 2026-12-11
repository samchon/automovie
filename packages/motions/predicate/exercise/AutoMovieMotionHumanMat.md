# src/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust

## @evidence contracts/development/common.md#meaningful-documentation

A standing performer selects a bench edge, the lowered trunk angle in degrees, the number of repetitions and the durations in seconds. A bearing upper back and two flat feet support the repetitions before the performer stands.

## @evidence contracts/development/implementation.md#principled-implementation

The support-sequence owner fits the two stance keys around the same bench point. At extension the torso continues through the thighs and the shanks drop to the planted soles. The mat repeater uses the author's lower key, extension and recovery timings.

## @evidence contracts/development/implementation.md#efficient-algorithms

Build the requested support sequence from the two keyed shapes. Prepare the contacts and joint trajectory on one clock, then sample the prepared body by time.

# src/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.burpee

## @evidence contracts/development/common.md#meaningful-documentation

Palm and toe stations define the crouch and long plank, then the chest contacts the floor before the press, tuck and final hop.

## @evidence contracts/development/implementation.md#principled-implementation

CrossFit's movement standard supplies the phase order. The supported solver transfers bearing between the authored hands, toes and chest. The ballistic solver handles the final flight after all floor contacts close.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template builds one clock and one support plan. Its seconds and contacts are authored for the occurrence.

# src/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.benchPress

## @evidence contracts/development/common.md#meaningful-documentation

The lifter takes a real bar in one hand and the other binds its grip at the supported bench. Chest and lockout cues delimit each repetition.

## @evidence contracts/development/implementation.md#principled-implementation

The model's shaft line and aperture place the bar at the displayed sternum. The support command keeps the back at the bench and feet on the floor; the existing custody move retains both hand offsets through the keyed bar path. The lowering and lockout follow the IPF's published movement sequence.

## @evidence contracts/development/implementation.md#efficient-algorithms

The supported bench pose and shaft datum are evaluated once. Both hands use the same prepared bar path for all repetitions.
