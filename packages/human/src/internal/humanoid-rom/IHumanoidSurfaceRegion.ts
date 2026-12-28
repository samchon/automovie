import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a region of the skin of a person lies: a ray from within a segment, whose exit
 * through the solids of the segment is the place of the region.
 */
export interface IHumanoidSurfaceRegion {
  /** The region. */
  region: string;

  /** Its station and outward direction. */
  definition: IHumanoidSurfaceRegion.IDefinition;
}

export namespace IHumanoidSurfaceRegion {
  /** A ray origin selected by `type`: a bone share or a stature level. */
  export type IOrigin =
    | IStation
    | ILevel;

  /** The ray of one region in the T-pose. */
  export interface IDefinition {
    /** Point of the segment from which the ray is measured. */
    station: IOrigin;

    /**
     * Starts the ray beside the station: at this share of the way from it to where the
     * segment ends in the unit direction `toward`. Absent, the ray starts at the station.
     */
    beside?: {
      toward: IAutoMovieVector3;
      share: number;
    };

    /** Outward direction. */
    direction: IAutoMovieVector3;

    /**
     * The region that lies at the same place of the other side. Absent, names that end in
     * `Left` and `Right` tell it, and any other region lies in the middle.
     */
    twin?: string;
  }

  /**
   * Where on a segment a region's ray starts: a share of the way from a bone's
   * joint toward a child joint, or the centre of the bone's collider bounds.
   */
  export interface IStation {
    /** Discriminator of a bone-share station. */
    type: "station";

    /** The bone. */
    bone: string;

    /** A child joint to interpolate toward, or the colliders' bounds centre. */
    toward: string | "centre";

    /** Share of the way toward the child joint. */
    share: number;

    /**
     * Rings share their forward tangent with a wider base ring.
     * Use that base on the current bone for true, or on the next bone
     * for a station approaching its rear rim from below.
     */
    frontTangent?: true | "end";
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

    /** The bone. */
    bone: string;

    /** The child joint the segment runs toward. */
    toward: string;

    /** Height above the floor at rest, as a share of the body's stature. */
    level: number;

    /** Landmark in the local drawing when the height estimate leaves its measured segment. */
    localShare?: number;
  }
}
