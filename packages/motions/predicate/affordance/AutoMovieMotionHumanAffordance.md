# src/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence contracts/development/common.md#meaningful-documentation

The performer names the articulated door and its handle, with the authored opening.

## @evidence contracts/development/implementation.md#principled-implementation

The placement drives the leaf through a grip on its moving handle. Ineligible leaf or grip geometry is refused.

## @evidence contracts/development/implementation.md#efficient-algorithms

The door owner prepares the grip and articulation tracks together on the action clock.

# src/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence contracts/development/common.md#meaningful-documentation

Operate works a mechanism with the selected hand and retains the driven part's final travel. A loaded native hinge declares inertia, friction torque and available tangential hand force. An inadequate force budget refuses the turn.

## @evidence contracts/development/implementation.md#principled-implementation

For a loaded hinge, dry friction leaves the available torque at the handle less the opposing torque about the pin. The operation divides this net torque by inertia to bound angular acceleration. A rest-to-rest minimum-jerk stroke has a known peak acceleration, so the operation can lengthen the stroke before it fits the grip and publishes the articulation drive. Both read the same stroke progress.

## @evidence contracts/development/implementation.md#efficient-algorithms

The force-limited duration is a closed form computed once before building the action clock. The load adds no per-frame calculation or simulation.
