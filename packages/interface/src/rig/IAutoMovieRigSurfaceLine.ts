import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** An edge or a curve: a line of points with a thickness. */
export interface IAutoMovieRigSurfaceLine {
  /** The variant. */
  readonly type: "line";

  /**
   * Points in the site's frame, metres, joined in order. Two points make a
   * straight edge.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieVector3[];

  /** Whether the last point joins the first. */
  readonly closed: boolean;

  /**
   * Radius of the round body around the line, metres. 0 is a sharp edge.
   *
   * @minimum 0
   */
  readonly radius: number;
}
