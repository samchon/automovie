import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** On a surface of another piece, such as a cup on a table. */
export interface IAutoMovieEnvironmentRelationOn {
  /** Discriminator. */
  type: "on";

  /** Id of the piece below. */
  piece: string;

  /**
   * Id of that model's level `stack-top` or `surface` site. The piece's lowest
   * point lies on it and its footprint inside it. What lies on a slope is an
   * entry of its own on the anchor `<piece>/<site>`.
   */
  site: string;

  /** Where its origin lies in the site's plane; at the site when absent. */
  at?: IAutoMovieEnvironmentPlanPoint;

  /** Turn about the site's `+Y`, degrees; 0 when absent. */
  heading?: number;
}
