import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";

/**
 * A trunk-frame rotation in model space.
 */
export function toModelEquineHeadReach(
  bars: IEquineHeadReachBars,
  rotation: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.multiply(bars.body, rotation),
    AutoMovieCoreQuaternion.inverse(bars.body),
  );
}
