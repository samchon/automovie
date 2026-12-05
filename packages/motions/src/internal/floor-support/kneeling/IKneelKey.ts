import type { IKneelFootKey } from "./IKneelFootKey";
import type { IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";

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
