import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { YAW } from "./YAW";

/**
 * A placement turned on the floor about its ankle's vertical.
 * Parameter foot: The placement.
 * Returns: The reader of the turned placement from the turn about +Y, degrees;
 * the same one for no turn.
 */
export function prepareHumanFootTurned(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement {
  return (degrees: number): IAutoMovieMotionHumanFoot.IPlacement =>
    degrees === 0
      ? foot
      : {
          ankle: foot.ankle,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(YAW(degrees), foot.rotation),
          ),
        };
}
