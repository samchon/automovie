import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * One continuous source address found by centre-height crossing.
 */
export interface IHumanNeckSurfacePath {
  /**
   * Actual chain owning the address.
   */
  chain: IAutoMovieLoftChain;

  /**
   * Source material station in calibration mm.
   */
  station: number;
}
