import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The hull of some points, each widened by a ball and by a disc, in the axes of a link. It
 * holds every point of one solid.
 */
export interface ISolidSize {
  /** x, y, z of each point, metres. */
  readonly points: Float64Array;

  /** Radius of the ball, metres. */
  readonly radius: number;

  /** The disc, or `null` when there is none. */
  readonly disc: ISolidSize.IDisc | null;

  /** Greatest distance of a point of the solid from the origin of its link, metres. */
  readonly lever: number;

  /**
   * The same without the ball, metres. A ball reaches as far in every direction however its
   * link turns, so only the way of its centre can leave a cubic.
   */
  readonly arm: number;

  /**
   * Optional outward-rounded local AABB `[cx, cy, cz, ex, ey, ez]` enclosing `points` for
   * O(1) conservative skip checks when a solid has many hull vertices.
   */
  readonly bounds?: Float64Array;
}
export namespace ISolidSize {
  /** A flat disc. */
  export interface IDisc {
    /** Unit direction square to it. */
    readonly axis: IAutoMovieVector3;

    /** Metres. */
    readonly radius: number;
  }
}
