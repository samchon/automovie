import type { IAutoMovieVector3 } from "@automovie/interface";

/** The frame a child's local direction is read in, about its parent axis. */
export interface IChildAxisFrame {
  /** The first unit vector perpendicular to the parent axis. */
  u: IAutoMovieVector3;

  /** The second unit vector perpendicular to the parent axis. */
  v: IAutoMovieVector3;
}
