# src/motion/IAutoMovieMotionHumanPose.ts#IAutoMovieMotionHumanPose.IKeys

## @evidence contracts/development/design.md#principled-representation

Key postures are whole postures at named instants, so a stage pose, a floor transition or a turn over is stated once and moved on one minimum-jerk path. Resting on a support and keeping a pivot are stated as a frame target and a bone, so the owner reads the written posture's own colliders and bones at each second instead of the law computing a height or an offset.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the keys, the channels, the support and the pivot.

# src/motion/IAutoMovieMotionHumanPose.ts#IAutoMovieMotionHumanPose.ILying

## @evidence contracts/development/design.md#principled-representation

A lying attitude is a heading and a turn about the body's own long axis, the two quantities a turn over and a log roll change, so neither law composes rotations itself.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The heading and the turn, both degrees.
