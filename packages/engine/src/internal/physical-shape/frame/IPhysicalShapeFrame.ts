import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/*
 * A shape's world frame.
 */
export interface IPhysicalShapeFrame {
  /*
   * The shape's world centre, metres.
   */
  centre: IAutoMovieVector3;
  /*
   * The shape's world rotation.
   */
  rotation: IAutoMovieQuaternion;
}
