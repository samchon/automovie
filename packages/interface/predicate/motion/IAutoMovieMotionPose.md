# src/motion/IAutoMovieMotionPose.ts#IAutoMovieMotionPose

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what one instant of an entity holds: the model origin's world placement, with the root link at its rest offset from it, each spherical joint's rotation from rest and each one-axis joint's value in degrees or metres, keyed by the link the joint moves.

## @evidence contracts/development/design.md#principled-representation

Placing the model origin rather than the root link lets a course or a carrier put its placement straight into the pose, as a skeleton node carries its root bone at its rest. Splitting rotations from travels follows the rig's joint kinds, so a value always reads in its joint's own unit and no joint needs a quaternion it cannot use.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A joint absent from both maps is at its rest or at the value its coupling gives, so a pose names only what moves, and the generic link union lets an entity's own link ids type its keys.
