import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A spine's bend in the heading frame about the root (`bend`).
 */
export interface IGestureStrokeBend {
  /**
   * The chest's turn off the straight trunk.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The straight trunk's chest.
   */
  from: IAutoMovieVector3;

  /**
   * The posed chest.
   */
  to: IAutoMovieVector3;
}
