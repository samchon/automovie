import type { IAutoMovieVector3 } from "@automovie/interface";

/** A displayed contact site: its world point and outward surface normal. */
export interface IHumanGroupSite {
  /** World point of the site. */
  point: IAutoMovieVector3;

  /** Outward unit surface normal at the site. */
  normal: IAutoMovieVector3;
}
