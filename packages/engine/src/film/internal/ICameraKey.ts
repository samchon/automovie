import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/*
 * One camera key: shot-local seconds, world position and world rotation.
 */
export interface IKey {
  /*
   * Shot-local seconds.
   */
  t: number;

  /*
   * World position in metres.
   */
  pos: IAutoMovieVector3;

  /*
   * World rotation.
   */
  rot: IAutoMovieQuaternion;
}
