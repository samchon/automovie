# src/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

## @evidence contracts/development/common.md#meaningful-documentation

Cross-body reaches beyond the opposite shoulder and places the other palm on the elbow. Quadriceps shifts onto the supporting sole, closes the raised knee and brings the same-side hand to the ankle. Tree places the raised sole against the standing calf and joins the palms before the chest. The hold and return retain the stretch vocabulary's public cues.

## @evidence contracts/development/implementation.md#principled-implementation

The staged shapes use the performer’s shoulder frame and the measured exterior of the lower leg. The keyed support fit solves each contact and its target bone together with the floor support. Quadriceps fits an included angle of at most 50 degrees between the thigh and shank, equivalent to at least 130 degrees of knee flexion. The admitted postures keep their relative contacts through the hold.

The phase-based support windows reuse TOWR's [contact-phase representation](https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/include/towr/variables/nodes_variables_phase_based.h). [Drake's relative position constraint](https://drake.mit.edu/pydrake/pydrake.multibody.inverse_kinematics.html#pydrake.multibody.inverse_kinematics.PositionConstraint) models the same frame relationship. The existing AutoMovie fit solves it with the authored floor contacts and the same body's joint limits.

## @evidence contracts/development/implementation.md#efficient-algorithms

The stretch binds each hand or foot to its own bone-local target once. Preparation fits the named postures and uses the same standing transfer for both single-leg stretches. Playback reads the prepared root and support tracks and follows the receiving bone during the hold.
