import type {
  IAutoMovieHumanHeadFrontSource,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadFrontSourceOf } from "../../../internal/head/head-front-source/humanHeadFrontSourceOf";

/**
 * The head's actual front scalar, composed in one crown-root clock.
 * The neck's source and the independently prepared upper head own the
 * bridge's endpoint jets. Clinical C is a population tangent construction,
 * not an additional individual skin point or an invented flat skin jet.
 */
export namespace AutoMovieHumanHeadFrontSource {
  /**
   * Compose the retained lower source, one regular bridge and the upper head.
   * The upper scalar is the original root-parameter spline of its anatomical
   * values, not an asserted exact replay of the analytic median between knots.
   *
   * @param plan Shared layout in calibration mm.
   * @param axis Actual original level-plane origin and basis.
   * @param sites Complete increasing mass stations with their original ids.
   * @param radius Already prepared actual neck source; absent only on a layout without neck curves.
   * @returns One source with complete normalized parameter jets at every knot.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    axis: IAutoMovieViewAxis.IAxis,
    sites: readonly IAutoMovieHumanHeadFrontSource.Site[],
    radius: IAutoMovieViewOutline.IOutline | null,
  ): IAutoMovieViewPart.IOutline {
    return humanHeadFrontSourceOf(plan, axis, sites, radius);
  }
}
