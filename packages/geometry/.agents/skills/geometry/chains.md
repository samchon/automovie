# Chains

Solve one- and two-segment chains in closed form. Return the original reach error with the clamped pose, because a clamped pose alone cannot certify contact. If the target coincides with the root, resolve the free direction from the reference pose or report it as undetermined.

Give each joint constraint one reader that every clamp, projection, score and validation calls. When a range depends on another angle, such as a twist limit that changes with the bend, declare the dependence in the constraint.

Read a model at the angle that is asked for, also past a stop, and tell the limit it passes beside the pose.
