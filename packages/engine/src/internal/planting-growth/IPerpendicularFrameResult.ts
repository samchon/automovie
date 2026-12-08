import type { IAutoMovieVector3 } from "@automovie/interface";

/** An orthonormal pair perpendicular to one unit axis. */
export interface IPerpendicularFrameResult {
  /** The first perpendicular unit vector. */
  u: IAutoMovieVector3;

  /** The second perpendicular unit vector. */
  v: IAutoMovieVector3;
}
