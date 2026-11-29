import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";

/**
 * A force application site on a person: a humanoid surface region or a point in
 * a named bone's local frame, measured in metres.
 */
export type AutoMovieHumanForceSite =
  | AutoMovieHumanForceSite.IRegion
  | AutoMovieHumanForceSite.IBonePoint;

export namespace AutoMovieHumanForceSite {
  /**
   * A force site as authored: tagged, a bare region name, or an earlier
   * untagged bone point.
   *
   * A bare region name is read as `{ type: "region", region }` and an untagged
   * bone point as `{ type: "bone", bone, point }`.
   */
  export type Input =
    | AutoMovieHumanForceSite
    | AutoMovieHumanoidRegion
    | ILegacyBonePoint;

  /** A force applied over one humanoid surface region. */
  export interface IRegion {
    /** Discriminant of the region site. */
    type: "region";

    /** The humanoid surface region the force acts on. */
    region: AutoMovieHumanoidRegion;

    /** Never present: a region site names no bone. */
    bone?: never;

    /** Never present: a region site states no bone-local point. */
    point?: never;
  }

  /** A force applied at one point fixed in a humanoid bone's frame. */
  export interface IBonePoint {
    /** Discriminant of the bone-point site. */
    type: "bone";

    /** The humanoid bone whose local frame holds the point. */
    bone: AutoMovieHumanoidBone;

    /** The application point in the bone's local frame, in metres. */
    point: IAutoMovieVector3;

    /** Never present: a bone-point site names no region. */
    region?: never;
  }

  /** An earlier untagged bone point, read as `IBonePoint`. */
  export interface ILegacyBonePoint {
    /** Absent: the supplied `bone` and `point` identify the variant. */
    type?: never;

    /** The humanoid bone whose local frame holds the point. */
    bone: AutoMovieHumanoidBone;

    /** The application point in the bone's local frame, in metres. */
    point: IAutoMovieVector3;

    /** Never present: a bone-point site names no region. */
    region?: never;
  }
}
