import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A ranged swinging foot at one lift: its ankle, its rotation and the height
 * of its lowest point.
 */
export interface IWalkReachSwingFoot {
  /** The ankle, world metres. */
  ankle: IAutoMovieVector3;

  /** The foot's world rotation. */
  rotation: IAutoMovieQuaternion;

  /** The height of the foot's lowest point, world metres. */
  low: number;
}
