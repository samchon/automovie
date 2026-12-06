import type { IAutoMovieSeededChainFit } from "@automovie/interface";

/**
 * A limb placed at a swivel and branch, with no search.
 */
export interface IHumanLimbPlaced extends IAutoMovieSeededChainFit {
  /**
   * The distance the end joint stops short of its target on the limb's legal
   * shell, metres.
   */
  shortfall: number;
}
