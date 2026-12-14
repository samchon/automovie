import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Current rigid-part rates after transferring the bone origin to its COM.
 */
export interface IPartRate {
  /*
   * Velocity at this part's centre of mass, common-frame metres per second.
   */
  velocity: IAutoMovieVector3;

  /*
   * Its bone's unchanged angular velocity, common-frame radians per second.
   */
  angular: IAutoMovieVector3;
}
