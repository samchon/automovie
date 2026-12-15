import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanNativeFeatureLawResolve } from "../../../internal/calibration/native-feature-law/humanNativeFeatureLawResolve";

/**
 * Resolve original material features once, taking only their directions from
 * placement. Shift is a longitudinal displacement in mm and follows the
 * window-length ratio; radial amplitude never changes it. This is an
 * independent new native feature law with a fixed invocation axis/turn, not a
 * nonlinear ambient pullback.
 */
export namespace AutoMovieHumanNativeFeatureLaw {
  /** Resolve placed directions and scale original material features. */
  export function resolve(
    original: readonly IAutoMovieLoftRelief[],
    placed: readonly IAutoMovieLoftRelief[],
    scale: (feature: IAutoMovieLoftRelief) => AutoMovieVector2Tuple,
    station: (s: number) => number,
  ): IAutoMovieLoftRelief[] {
    return humanNativeFeatureLawResolve(original, placed, scale, station);
  }
}
