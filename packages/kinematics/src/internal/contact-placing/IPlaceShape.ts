import type { IAutoMovieStagingOpponent } from "@automovie/interface";

/** One line or circle in the plane of a ground that limits where an end may stand. */
export interface IPlaceShape {
  /**
   * What it allows.
   *
   * - `edge`: the side of a line against its normal.
   * - `inside`: a disc.
   * - `outside`: all but a disc.
   */
  readonly type: "edge" | "inside" | "outside";

  /** Unit normal of the line away from what is allowed, or the centre, along `+X`. */
  readonly x: number;

  /** The same along `+Z`. */
  readonly z: number;

  /**
   * Distance of the line from the origin along its normal, or the radius, metres. A
   * negative radius allows no place at all.
   */
  readonly size: number;

  /** Who states the limit. */
  readonly by: IAutoMovieStagingOpponent;
}
