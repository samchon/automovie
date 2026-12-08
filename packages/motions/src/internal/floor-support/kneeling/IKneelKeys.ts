import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKneelKey } from "./IKneelKey";

/**
 * The solved key states and the frame they were solved in.
 */
export interface IKneelKeys {
  /**
   * Standing, stepped back, on one knee, then on both knees and sitting back
   * when asked.
   */
  keys: IKneelKey[];

  /**
   * The heading's unit vector.
   */
  forward: IAutoMovieVector3;

  /**
   * The hip joints from the root.
   */
  rest: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The root's place about which it turns as the hips sit back: the first
   * knee's, as the root.
   */
  pivot: IAutoMovieVector3;

  /**
   * The standing leg's length from hip joint to ankle as a share of the thigh
   * and the shank.
   */
  extension: number;
}
