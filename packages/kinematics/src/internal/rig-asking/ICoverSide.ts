import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One side of a surface on which something can lie, in the axes of the link that bears it.
 *
 * All lengths are metres.
 */
export interface ICoverSide {
  /**
   * The distance of a point from each convex part of the side. Where the least of them is
   * 0, the point is not away from it. The distance from a convex body is a convex function.
   */
  readonly parts: readonly ((point: IAutoMovieVector3) => number)[];

  /**
   * How deep the segment or the triangle with these corners goes below the side, 0 or less
   * where it does not, or `null` for a side without a depth.
   */
  readonly sunk: ((corners: readonly IAutoMovieVector3[]) => number) | null;

  /**
   * The greatest height over the side, where a line or an outline with these corners lies
   * wholly above it, and `null` where it does not. It is given where the side has more
   * than one part.
   */
  readonly above: ((
    corners: readonly IAutoMovieVector3[],
    closed: boolean,
  ) => number | null) | null;
}
