import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One declared surface of a support in the world.
 */
export interface ISurface {
  /**
   * The affordance id of an authored support, when available.
   */
  id?: string;

  /**
   * Its centre.
   */
  origin: IAutoMovieVector3;

  /**
   * Its frame's world rotation: +Y up, width along X, depth along Z.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * Its extent along X, metres.
   */
  width: number;

  /**
   * Its extent along Z, metres.
   */
  depth: number;
}
