import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centreline of a slender chain of convex solids and its cross-sectional properties. */
export interface ICordCourse {
  /** Ordered centreline vertices; a closed loop does not repeat its first vertex. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Whether the final segment closes back to the first vertex. */
  readonly closed: boolean;

  /** Maximum equivalent round-cord radius across all segments, metres. */
  readonly radius: number;

  /** Minimum equivalent round-cord radius across all segments, metres. */
  readonly thinnest: number;

  /**
   * Flat-side orientation and anisotropy for each straight segment, or `null` when any
   * segment bends isotropically.
   */
  readonly flat: readonly ICordCourse.ISide[] | null;
}
export namespace ICordCourse {
  /** Flat-side parameters for an anisotropic cross section. */
  export interface ISide {
    /** Unit normal pointing out of the flat face (weak bending axis). */
    readonly out: IAutoMovieVector3;

    /** Thickness between the two flat faces, metres. */
    readonly thickness: number;

    /** Ratio of strong-axis to weak-axis second moment of area. */
    readonly stiffer: number;
  }
}
