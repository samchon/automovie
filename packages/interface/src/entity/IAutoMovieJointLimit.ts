import type { IAutoMovieJointLimitRange } from "./IAutoMovieJointLimitRange";
import type { IAutoMovieJointLimitRotation } from "./IAutoMovieJointLimitRotation";

/**
 * A joint's allowed values: the one limit resource every rig, solver and
 * validator reads, after Godot's `JointLimitation3D` resource.
 *
 * A limit is a value, so a range-of-motion table, a species table or a vehicle
 * sheet exports one constant and many joints share it. `IRange` bounds a
 * one-degree-of-freedom joint in its own unit (degrees for a revolute joint,
 * metres for a prismatic one); either side may be `±Infinity`, which bounds
 * nothing on that side. The rotational variants bound a spherical joint:
 * `IClinical` by flexion, abduction and twist boxes, `ISwingTwist` by the
 * swing-twist decomposition from rest, `ICone` by a circular swing cone with a
 * twist interval, and `IFree` not at all.
 */
export type IAutoMovieJointLimit =
  | IAutoMovieJointLimitRange
  | IAutoMovieJointLimitRotation;
