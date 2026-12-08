import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKneelFootKey } from "./IKneelFootKey";

/**
 * A key state: the root and both feet.
 */
export interface IKneelKey {
  /**
   * The root, world metres.
   */
  root: IAutoMovieVector3;

  /**
   * The feet.
   */
  feet: Record<AutoMovieHumanSide, IKneelFootKey>;
}
