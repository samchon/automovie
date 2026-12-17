import type { IAutoMovieVector3 } from "@automovie/interface";

/** The body as it leaves its support: what a flight starts from. */
export interface IFlightRelease {
  /** The root, world metres. */
  position: IAutoMovieVector3;

  /** The root's velocity, world metres per second. */
  velocity: IAutoMovieVector3;

  /**
   * The lowest sole point, world metres: on the support the feet leave, or
   * wherever the soles hang when nothing bears them.
   */
  lowest: IAutoMovieVector3;
}
