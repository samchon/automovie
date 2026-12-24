import type { IAutoMovieSubdivisionCrease } from "./IAutoMovieSubdivisionCrease";

/**
 * Input topology and independently owned output of a one-shot inverse
 * subdivision fit.
 */
export namespace IAutoMovieFitSubdivisionLimit {
  /**
   * Solve control positions of a quad cage whose Catmull-Clark limit surface
   * passes through given targets, one per vertex.
   *
   * The limit point of a cage vertex is a fixed linear combination of the
   * vertex and its one-ring. An interior vertex of valence `n` goes to `(n^2 P
   *
   * - 4 sum E + sum D) / (n (n + 5))`, its edge neighbours `E`and the opposite
   *   corners`D`of its quads (Halstead, Kass and DeRose 1993, SIGGRAPH,
   *   "Efficient, fair interpolation using Catmull-Clark surfaces"); a boundary
   *   vertex, whose boundary is an infinitely sharp crease, goes to`(A + 4 P +
   *   B) / 6`along its two boundary neighbours, the cubic B-spline
   *   limit`subdivideSurface`gives boundaries. Interpolation is the linear
   *   system`L P = T`, solved until the largest residual falls below 1e-10 of
   *   the targets' extent. Where no controls meet the targets, the nearest found
   *   are returned with their residual.
   *
   * Pinned vertices keep their target as their control position and are not
   * solved, which is how a cage meets a fixed junction ring exactly: their
   * limit points then depend on the cage around them.
   */
  export interface IProps {
    /**
     * Borrowed quad corner ordinals on a consistently wound manifold cage. Each
     * vertex participates in a face and has zero or two boundary edges.
     */
    faces: ReadonlyArray<readonly number[]>;

    /**
     * Packed finite XYZ limit targets in one common frame and unit, metres for
     * surface networks. Supply one triple per cage vertex; a length that is not
     * a multiple of three or a non-finite coordinate is refused. An empty cage
     * yields empty controls and zero residual.
     */
    targets: readonly number[];

    /**
     * True holds that vertex's control at its target rather than solving its
     * limit point. Missing entries, including an omitted mask, mean false;
     * surplus entries are ignored.
     */
    pinned?: readonly boolean[];

    /**
     * Optional authored sharp or semi-sharp cage edges; omitted means every
     * interior edge is smooth. Limit masks follow the same
     * DeRose-Kass-Truong (1998) and OpenSubdiv `Sdc::Crease` rules as
     * `subdivideSurface`.
     */
    creases?: readonly IAutoMovieSubdivisionCrease[];
  }

  /** Controls and the measured free-vertex residual from a one-shot fit. */
  export interface IResult {
    /**
     * Newly allocated mutable packed XYZ controls, in targets' frame and unit.
     * Held controls equal their target; no storage is shared with input
     * arrays.
     */
    positions: number[];

    /**
     * Largest Euclidean free-vertex residual of the returned controls, in the
     * target length unit. Above 1e-10 of the targets' extent the targets are not
     * met; zero if no vertex is free.
     */
    residual: number;
  }
}
