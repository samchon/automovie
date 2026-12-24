import type { IAutoMovieRegisteredPlanarCurvePiece } from "./IAutoMovieRegisteredPlanarCurvePiece";

/**
 * Choices and error receipts for bounded planar coefficient reduction.
 */

export namespace IAutoMovieCompactCurveApproximation {
  /**
   * Error tolerance, candidate degrees and bounded subdivision work for planar
   * curve reduction.
   *
   * The fitter subdivides within mandatory smooth chart boundaries. Source knots
   * end the source's polynomials inside those charts.
   */
  export interface IOptions {
    /**
     * Positive length in millimetres that the distance between the source and an
     * admitted piece does not exceed anywhere.
     *
     * @exclusiveMinimum 0
     */
    toleranceMm: number;

    /**
     * Fixed polynomial degree of the pieces, or a range of which each piece
     * takes the lowest degree that meets the tolerance. Two fixed end tangents
     * need at least degree three.
     */
    degree: number | IDegreeRange;

    /**
     * Whether a positive bitangent conic is tried before the polynomials.
     *
     * @default false
     */
    conics?: boolean;

    /**
     * Positive safe-integer budget for accepted pieces and unresolved leaves.
     *
     * @exclusiveMinimum 0
     * @type int64
     * @maximum 9007199254740991
     */
    maximumPieces: number;

    /**
     * Positive safe-integer limit through 52 on binary subdivision depth in an
     * initial smooth chart.
     *
     * @exclusiveMinimum 0
     */
    maximumDepth: number;

    /**
     * Positive safe-integer budget for source position and derivative
     * invocations, including nested conic fitting.
     *
     * @exclusiveMinimum 0
     * @type int64
     * @maximum 9007199254740991
     */
    maximumQueries: number;
  }

  /** Inclusive range of polynomial degrees, tried from the lowest upward. */
  export interface IDegreeRange {
    /**
     * Lowest admitted degree.
     *
     * @type int32
     * @minimum 3
     */
    minimum: number;

    /**
     * Highest admitted degree, at least the lowest.
     *
     * @type int32
     * @minimum 3
     */
    maximum: number;
  }

  /**
   * Reduction receipt with coverage status, accepted pieces, error and work.
   *
   * The error covers every retained interval. It says nothing about a changed
   * topology, such as a new self-intersection.
   */
  export interface IResult {
    /**
     * Coverage state. Complete covers the requested chart domain,
     * partial retains some covering pieces, and refused transfers no pieces.
     */
    status: "complete" | "partial" | "refused";

    /**
     * Admitted registered pieces in increasing source order. Omitted intervals
     * have no fabricated replacement.
     */
    pieces: readonly IAutoMovieRegisteredPlanarCurvePiece[];

    /**
     * Largest discrepancy read at a source parameter over retained pieces in
     * millimetres. An empty result reports zero.
     */
    maximumSampleErrorMm: number;

    /**
     * Scalar storage measure with two coordinates per control and three
     * metadata scalars per piece. Exactly shared adjacent endpoints count
     * once.
     */
    storedScalars: number;

    /**
     * Actual number of position and derivative callback invocations. Cached
     * position reads avoid a repeat charge.
     */
    queries: number;

    /**
     * Ordered messages describing the scope, input refusals and reasons for
     * unprocessed geometry.
     */
    diagnostics: readonly string[];

    /**
     * Length in millimetres that the distance between the source and the
     * retained pieces does not exceed anywhere, up to binary64 rounding. Null
     * when the source declares no polynomial degree, since its distance to the
     * fitted interpolant is then only measured, and for a refused fit.
     */
    errorBoundMm: number | null;
  }
}
