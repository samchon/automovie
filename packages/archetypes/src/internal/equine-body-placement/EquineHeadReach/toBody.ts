import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBars } from "./IBars";

/**
 * A model-space vector in the trunk's frame.
 */
export function toBody(bars: IBars, vector: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(bars.body),
    vector,
  );
}
