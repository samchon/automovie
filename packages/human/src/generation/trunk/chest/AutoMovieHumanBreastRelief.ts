import type {
  IAutoMovieHumanBreastRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanBreastReliefCreate } from "../../../internal/chest/breast-relief/humanBreastReliefCreate";

/**
 * The breasts merged into the trunk: the left breast's dome sampled as a
 * relief window over the trunk's chart, moving the base along the breast's own
 * axis, and the right window its reflection (rule J6). The window's lower edge
 * is the inframammary fold; its phases span the footprint's lateral reach. At
 * the window's edge the height, slope and curvature vanish (J7), so the seam
 * with the thorax is C2 by construction.
 */
export namespace AutoMovieHumanBreastRelief {
  /**
   * Both breasts' windows.
   *
   * @param input The dome, the base and the phase map.
   * @returns The left and the right window.
   */
  export function create(
    input: IAutoMovieHumanBreastRelief.IInput,
  ): IAutoMovieLoftRelief[] {
    return humanBreastReliefCreate(input);
  }
}
