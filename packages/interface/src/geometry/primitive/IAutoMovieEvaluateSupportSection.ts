import type { IAutoMovieSupportSectionVertex } from "../mesh/IAutoMovieSupportSectionVertex";

/** Single-query convex section intersection from fixed oriented half-planes. */
export namespace IAutoMovieEvaluateSupportSection {
  /**
   * One admitted set of oriented half-planes in the metre chart of any plane.
   *
   * The input premises include finite dense arrays, matching offsets and a
   * bounded intersection with unit directions. The evaluator delegates
   * uncertain incidence to the determinant sign for the supplied binary64
   * data.
   */
  export interface IInput {
    /** Ordered dense finite unit normal pairs around a bounded chart. */
    normals: readonly (readonly [number, number])[];

    /**
     * One borrowed finite metre offset per corresponding normal for the
     * inequality of normal times point at most offset.
     */
    offsets: readonly number[];

    /**
     * Finite threshold in (0, 1), in absolute determinant units for unit
     * directions. A feasible tight pair below this threshold refuses. Omit it to
     * accept corners of any angle.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    minimumDirectionSine?: number;
  }

  /**
   * New mutable polygon of feasible corners in counterclockwise order of the plane's coordinates, with
   * implicit closure.
   *
   * A result has at least three distinct vertices and positive representable
   * signed area.
   */
  export type IResult = IAutoMovieSupportSectionVertex[];
}
