import type { IAutoMovieAngleRange } from "../skeleton/IAutoMovieAngleRange";
import type { IAutoMovieJointConstraint } from "../skeleton/IAutoMovieJointConstraint";
import type { IAutoMovieSwingTwistLimit } from "../skeleton/IAutoMovieSwingTwistLimit";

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
  | IAutoMovieJointLimit.IRange
  | IAutoMovieJointLimit.IRotation;

/** The variants of {@link IAutoMovieJointLimit}. */
export namespace IAutoMovieJointLimit {
  /** The limits a spherical joint may carry. */
  export type IRotation = IClinical | ISwingTwist | ICone | IFree;

  /** A closed interval of one joint value. */
  export interface IRange {
    /** The variant. */
    type: "range";

    /** The least value, in the joint's unit; `-Infinity` for no lower bound. */
    min: number;

    /**
     * The greatest value, in the joint's unit, at least `min`; `Infinity` for
     * no upper bound.
     */
    max: number;
  }

  /**
   * Clinical boxes on flexion, abduction and twist, read on the joint's own
   * axes (`IAutoMovieJointConstraint`).
   */
  export interface IClinical {
    /** The variant. */
    type: "clinical";

    /** The boxes, degrees. */
    constraint: IAutoMovieJointConstraint;
  }

  /** A swing-twist region measured from the rest pose. */
  export interface ISwingTwist {
    /** The variant. */
    type: "swing-twist";

    /** The region, degrees. */
    limit: IAutoMovieSwingTwistLimit;
  }

  /**
   * A circular swing cone about the joint's rest direction with a twist
   * interval, the usual ragdoll limit.
   */
  export interface ICone {
    /** The variant. */
    type: "cone";

    /** The cone's half angle, degrees, from 0 through 180. */
    swing: number;

    /** The twist about the swung direction, degrees. */
    twist: IAutoMovieAngleRange;
  }

  /** No rotational bound. */
  export interface IFree {
    /** The variant. */
    type: "free";
  }
}
