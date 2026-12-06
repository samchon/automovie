import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hoof's world path between two footholds, by its share of the swing.
 */
export interface IEquineScramblePath {
  /**
   * The world foothold point.
   */
  point: (ratio: number) => IAutoMovieVector3;
  /**
   * The footing's unnormalized world normal under it.
   */
  normal: (ratio: number) => IAutoMovieVector3;
  /**
   * The hoof's world rotation on the footing.
   */
  rotation: (ratio: number) => IAutoMovieQuaternion;
}
