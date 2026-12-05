import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a foot stands.
 */
export interface IStuntFallFoot {
  /**
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * The foot's world rotation from its rest.
   */
  rotation: IAutoMovieQuaternion;
}
