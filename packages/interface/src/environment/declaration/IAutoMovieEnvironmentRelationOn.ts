import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** On a surface of another piece, such as a cup on a table. */
export interface IAutoMovieEnvironmentRelationOn {
  /** Discriminator. */
  type: "on";

  /** Id of the piece below. */
  piece: string;

  /**
   * Id of a site of that model with an area, such as a `surface`, a `stack-top` or a
   * `seat`. The piece's lowest point lies on it and its footprint inside it. On a site that
   * leans the piece leans with it.
   */
  site: string;

  /** Where its origin lies in the site's plane; at the site when absent. */
  at?: IAutoMovieEnvironmentPlanPoint;

  /** Turn about the site's `+Y`, degrees; 0 when absent. */
  heading?: number;
}
