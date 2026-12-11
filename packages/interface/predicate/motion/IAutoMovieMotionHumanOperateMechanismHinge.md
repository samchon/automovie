# src/motion/IAutoMovieMotionHumanOperateMechanismHinge.ts#IAutoMovieMotionHumanOperateMechanismHinge

## @evidence contracts/development/common.md#meaningful-documentation

`swing` advances the articulation in degrees. A loaded operation works on the native prop hinge and bounds the stroke's speed by the stated hand force.

## @evidence contracts/development/design.md#principled-representation

An unloaded operation can name a hinge line with a point. A loaded operation needs its handle to ride the native hinge so the available torque and the displayed travel share the same axis. The operation refuses a custom axis with a load.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Load is optional on the hinge mechanism. The same stroke clock drives the articulated leaf and places the hand on its contact.

# src/motion/IAutoMovieMotionHumanOperateMechanismHinge.ts#IAutoMovieMotionHumanOperateMechanismHinge.ILoad

## @evidence contracts/development/common.md#meaningful-documentation

The hand's force is a positive tangential limit in newtons at the handle. It includes the effort to overcome the hinge's dry friction and accelerate its inertia.

## @evidence contracts/development/design.md#principled-representation

The operation checks the inertia, friction and force when preparing the plan. It refuses a nonzero swing when the handle has no lever arm or the available torque cannot exceed the friction threshold.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The load reuses the hinge's mechanical properties and adds only the hand force. The planner takes the lever arm from the handle and native pin, so the caller supplies no second contact geometry.
