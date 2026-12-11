# src/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

## @evidence contracts/development/common.md#meaningful-documentation

Cross-body reaches beyond the opposite shoulder and places the other palm on the elbow. Quadriceps shifts onto the supporting sole, closes the raised knee and brings the same-side hand to the ankle. Tree places the raised sole against the standing calf and joins the palms before the chest. The hold and return retain the stretch vocabulary's public cues.

## @evidence contracts/development/implementation.md#principled-implementation

The staged shapes use the performer’s shoulder frame and the measured exterior of the lower leg. The keyed support fit solves each contact and its target bone together with the floor support. Quadriceps fits an included angle of at most 50 degrees between the thigh and shank, equivalent to at least 130 degrees of knee flexion. The admitted postures keep their relative contacts through the hold.

The phase-based support windows reuse TOWR's [contact-phase representation](https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/include/towr/variables/nodes_variables_phase_based.h). [Drake's relative position constraint](https://drake.mit.edu/pydrake/pydrake.multibody.inverse_kinematics.html#pydrake.multibody.inverse_kinematics.PositionConstraint) models the same frame relationship. The existing AutoMovie fit solves it with the authored floor contacts and the same body's joint limits.

## @evidence contracts/development/implementation.md#efficient-algorithms

The stretch binds each hand or foot to its own bone-local target once. Preparation fits the named postures and uses the same standing transfer for both single-leg stretches. Playback reads the prepared root and support tracks and follows the receiving bone during the hold.

# src/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence contracts/development/common.md#meaningful-documentation

The seated performer folds forward from long sitting, with the heels down and the specified hip and spinal angles.

## @evidence contracts/development/implementation.md#principled-implementation

The support fit uses the actual seat and heel stations and the authored key shape. The return uses the entered seated pose.

## @evidence contracts/development/implementation.md#efficient-algorithms

One support plan covers the hold and return.

# src/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch

## @evidence contracts/development/common.md#meaningful-documentation

The named leg stays extended and the opposite knee turns out while the sole meets the extended thigh.

## @evidence contracts/development/implementation.md#principled-implementation

The existing same-body support reads the thigh's local anatomical frame with the extended heel and seat bearings active. The caller states the bent leg and trunk preferences in degrees.

## @evidence contracts/development/implementation.md#efficient-algorithms

The same fold planner binds one extra framed contact and uses the shared support sampler.

# src/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring

## @evidence contracts/development/common.md#meaningful-documentation

The scene partner takes the calf at the first reach. The stretched performer stays supported during isometric effort, deepens after relaxation, then lowers the leg.

## @evidence contracts/development/implementation.md#principled-implementation

The leg holds its first keyed angle for the staged contraction, then moves to the caller's second angle. A live partner touch uses the calf-acquisition cue, and the caller supplies each stage's duration. The contract-relax study supplies the movement sequence. Its six-second contraction is the duration chosen in the Gallery scene. [Feland and Marin, contract-relax hamstring study](https://pubmed.ncbi.nlm.nih.gov/15273211/)

## @evidence contracts/development/implementation.md#efficient-algorithms

The back support and right or left leg pose curves prepare once on the same clock.
