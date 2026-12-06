import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A support rectangle's world centre and orientation.
 */
export interface IRectangle {
  /**
   * Its centre, world metres.
   */
  origin: IAutoMovieVector3;
  /**
   * Its orientation, world.
   */
  rotation: IAutoMovieQuaternion;
}
