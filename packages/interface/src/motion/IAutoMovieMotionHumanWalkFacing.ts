import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * How much of its speed and step a walk keeps when the body does not face the
 * way it goes: all of it forward, `BACKWARD` going backward, and going sideways
 * the step that does not cross the feet, the feet's rest separation, blended by
 * the squared cosine and sine of the angle between the way and the facing at
 * the walk's start. The cadence is the gait's own either way.
 */
export namespace IAutoMovieMotionHumanWalkFacing {
  /**
   * Which way a walking body faces, apart from the way it goes: a fixed
   * heading, degrees about +Y (0 faces +Z), or the heading toward a floor point
   * turned by `turn` degrees (0 when absent), read where each footprint lies
   * (`walkSteps`).
   */
  export type IFacing = Selection | Legacy;

  /** A tagged facing: a fixed heading or toward a floor point. */
  export type Selection = IYaw | IToward;

  /**
   * An earlier untagged facing, identified by whether it gives `yaw` or
   * `toward`.
   */
  export type Legacy = ILegacyYaw | ILegacyToward;

  /** Facing a fixed heading throughout the walk. */
  export interface IYaw extends IYawFields {
    /** Discriminant of the fixed heading. */
    type: "yaw";
  }

  /** Facing toward a world point, read at each footprint. */
  export interface IToward extends ITowardFields {
    /** Discriminant of the facing toward a point. */
    type: "toward";
  }

  /** An earlier untagged fixed heading, read as `IYaw`. */
  export interface ILegacyYaw extends IYawFields {
    /** Absent: the supplied `yaw` identifies the variant. */
    type?: never;
  }

  /** An earlier untagged facing toward a point, read as `IToward`. */
  export interface ILegacyToward extends ITowardFields {
    /** Absent: the supplied `toward` identifies the variant. */
    type?: never;
  }

  interface IYawFields {
    /** Fixed heading in degrees about world +Y, zero toward +Z. */
    yaw: number;
    toward?: never;
    turn?: never;
  }

  interface ITowardFields {
    yaw?: never;

    /** World-space point, metres, toward which the walking body faces. */
    toward: IAutoMovieVector3;

    /**
     * Additional yaw in degrees relative to the direction toward the point;
     * zero when omitted.
     */
    turn?: number;
  }
}
