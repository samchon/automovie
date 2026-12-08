import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";

/**
 * A trunk-frame rotation in model space.
 */
export function toModelEquineHeadReach(
  bars: IEquineHeadReachBars,
  rotation: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(bars.body, rotation),
    AutoMovieEngineQuaternion.inverse(bars.body),
  );
}
