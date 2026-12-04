import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IBars } from "./IBars";

/**
 * A trunk-frame rotation in model space.
 */
export function toModel(
  bars: IBars,
  rotation: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(bars.body, rotation),
    AutoMovieEngineQuaternion.inverse(bars.body),
  );
}
