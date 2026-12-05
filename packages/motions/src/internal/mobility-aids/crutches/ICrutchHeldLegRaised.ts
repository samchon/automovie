import type { IAutoMovieHumanLimbReference } from "@automovie/interface";

/**
 * The leg where it starts to fold: its hip's and knee's angles and its
 * ankle's, degrees.
 */
export interface ICrutchHeldLegRaised extends IAutoMovieHumanLimbReference {
  /**
   * The ankle's `[flexion, abduction, twist]`, degrees.
   */
  foot: readonly [number, number, number];
}
