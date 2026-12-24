import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieDrawnSurfacePoint } from "./IAutoMovieDrawnSurfacePoint";

/** One drawn surface the ray through a picked point crosses. */
export interface IAutoMovieInspectionPickHit {
  /** Inspection path of the drawn object hit. */
  path: string;

  /**
   * Whether the material draws opaque: false for a transparent or transmissive
   * material, which the picture shows the next hit through.
   */
  opaque: boolean;

  /** Depth of the hit along the camera's view axis, metres. */
  depth: number;

  /** World point of the hit, metres. */
  point: IAutoMovieVector3;

  /** The hit as a point of its surface, which another frame can place again. */
  surface: IAutoMovieDrawnSurfacePoint;

  /**
   * What is known of the object there, in reading order: its scene node, its
   * copy in a batch, its bone, its material, then whatever its owners tell. What
   * does not apply is left out.
   */
  attributes: IAutoMovieInspectionPickHit.IAttribute[];
}

/** Named shapes of `IAutoMovieInspectionPickHit`. */
export namespace IAutoMovieInspectionPickHit {
  /** One thing known of a hit. */
  export interface IAttribute {
    /**
     * What it is, for a program that reads it: `node`, `instance`, `bone`,
     * `bone.weight`, `material`, `material.type`, or a name of its owner's.
     */
    id: string;

    /** What it is, as a person reads it before the value. */
    label: string;

    /** The value; a number is finite. */
    value: string | number;

    /** Unit of a number, such as `m`. */
    unit?: string;

    /** Smallest step of a number that has a meaning, in its unit. */
    resolution?: number;
  }
}
