import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Round bars from each point to the next: a hoop, a bent handle, a coiled rope.
 * Each bar is one cell, in order of the points.
 */
export interface IAutoMovieModelShapePath {
  /** Discriminator. */
  type: "path";

  /**
   * Centres of the bars' ends in the part's frame, metres.
   *
   * @minItems 2
   */
  points: readonly IAutoMovieVector3[];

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
