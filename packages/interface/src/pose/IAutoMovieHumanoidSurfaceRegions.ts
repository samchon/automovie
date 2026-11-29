import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Where on a segment a region's ray starts: a share of the way from a bone's
 * joint toward a child joint or up to the top of its colliders, or the centre
 * of the bone's collider bounds. A region's station and rest-frame outward
 * direction: the ray whose exit through the segment's colliders is the region's
 * point.
 */
export namespace IAutoMovieHumanoidSurfaceRegions {
  /** A ray origin selected by `type`: a bone share or a stature level. */
  export type IOrigin = IStation | ILevel;

  /**
   * A tagged origin or its earlier untagged spelling. An untagged origin with
   * `level` is a level; otherwise it is a station.
   */
  export type IOriginInput = IOrigin | ILegacyStation | ILegacyLevel;

  /** The earlier untagged spelling of a station. */
  export interface ILegacyStation extends Omit<IStation, "type"> {
    /** Absent on the untagged spelling. */
    type?: undefined;
  }

  /** The earlier untagged spelling of a level. */
  export interface ILegacyLevel extends Omit<ILevel, "type"> {
    /** Absent on the untagged spelling. */
    type?: undefined;
  }

  /**
   * Where on a segment a region's ray starts: a share of the way from a bone's
   * joint toward a child joint or up to the top of the bone's colliders, or the
   * centre of the bone's collider bounds.
   */
  export interface IStation {
    /** Discriminator of a bone-share station. */
    type: "station";

    /** A station is placed by its share and carries no level. */
    level?: never;

    /** The bone. */
    bone: AutoMovieHumanoidBone;

    /**
     * What the station moves toward: a child joint; `"top"`, the point of the
     * colliders' rest bounds' top straight above the joint, which a part of the
     * colliders reaching below the joint does not move; or `"centre"`, the
     * colliders' bounds centre, where the share is unused.
     */
    toward: AutoMovieHumanoidBone | "top" | "centre";

    /** Share of the way from the joint toward `toward`. */
    share: number;
  }

  /**
   * A region's station and rest-frame outward direction: the ray whose exit
   * through the segment's colliders is the region's point.
   */
  export interface IDefinition {
    /** Ray origin. */
    station: IOrigin;

    /** Outward direction in the T-pose rest frame. */
    direction: IAutoMovieVector3;
  }

  /**
   * Where on a segment a region's ray starts by the body's own measure: the
   * point of the segment from a bone's joint toward a child joint that stands,
   * at rest, at a share of the body's stature above the floor. A landmark that
   * anthropometry measures as a height (the tenth rib's) lies between two
   * joints at a share of the segment that differs from body to body, so it is
   * placed by its height and not by a share of the bone.
   */
  export interface ILevel {
    /** Discriminator of a stature level. */
    type: "level";

    /** A level is placed by its height and carries no share. */
    share?: never;

    /** The bone. */
    bone: AutoMovieHumanoidBone;

    /** The child joint the segment runs toward. */
    toward: AutoMovieHumanoidBone;

    /** Height above the floor at rest, as a share of the body's stature. */
    level: number;
  }
}
