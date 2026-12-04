# src/motion/IAutoMovieMotionHumanPreparedLimb.ts#IAutoMovieMotionHumanPreparedLimb

## @evidence contracts/development/common.md#meaningful-documentation

The track gives its position in metres in the named frame or world space. Swivel and twist are radians. A prepared wrist curve supplies local clinical angles in degrees to the evaluator.

## @evidence contracts/development/design.md#principled-representation

The track preparer fits each key against the rig before writing its curves. Bare hand contacts with a preferred attitude may carry the fitted wrist angles. Live rotation targets and older tracks retain the world rotation path.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The evaluator uses the existing curve representation for the fitted wrist. It samples the same limb track and places the wrist position using the existing swivel and twist.
