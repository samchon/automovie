import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * How hard a frame stands against being pushed out of its place.
 *
 * It decides what gives way when something meets the frame, and with the speed
 * there how great the force becomes. It does not change where the frame goes.
 */
export interface IAutoMovieStagingStiffness {
  /**
   * Newtons per metre along each axis.
   *
   * Each is 0 or greater.
   */
  readonly place: IAutoMovieVector3;

  /**
   * Newton metres per radian about each axis. Absent, the joints alone decide.
   *
   * Each is 0 or greater.
   */
  readonly turn?: IAutoMovieVector3;
}
