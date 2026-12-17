import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";

/**
 * A model-space vector in the trunk's frame.
 */
export function toBodyEquineHeadReach(
  bars: IEquineHeadReachBars,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(bars.body),
    vector,
  );
}
