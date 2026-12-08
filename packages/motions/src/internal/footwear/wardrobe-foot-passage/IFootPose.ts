import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The working foot's bone where a goal puts it: its ankle and its turn.
 */
export interface IFootPose {
  /**
   * The ankle, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The foot's world rotation from its rest.
   */
  rotation: IAutoMovieQuaternion;
}
