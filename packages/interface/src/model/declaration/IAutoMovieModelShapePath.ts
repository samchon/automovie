import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";
import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";

/**
 * Round bars from each point to the next: a hoop, a bent handle, a coiled rope.
 * Each bar is one cell, in order of the points.
 */
export interface IAutoMovieModelShapePath {
  /** Discriminator. */
  type: "path";

  /**
   * Centres of the bars' ends, metres: two or more, or three when `closed`.
   *
   * @minItems 1
   */
  points: readonly (IAutoMovieModelPoint | IAutoMovieModelEllipticArc)[];

  /**
   * Radius in metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /** Joins the last point to the first; open when absent. */
  closed?: boolean;

  /** Adds hemispherical ends to every bar; flat when absent. */
  round?: boolean;
}
