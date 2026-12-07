import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A planted foot's placement under a heel rise and its toes' flexion,
 * degrees.
 */
export interface IHeeled {
  /**
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;
  /**
   * The foot's world rotation.
   */
  rotation: IAutoMovieQuaternion;
  /**
   * The toes' flexion from the foot, degrees, positive lifting them.
   */
  toes: number;
}
