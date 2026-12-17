import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanTravelLeafWalkPlanTurned as turned } from "./humanTravelLeafWalkPlanTurned";

/**
 * A rotation's turn about the world's vertical, degrees in (-180, 180]: the
 * twist of its swing-twist decomposition about +Y.
 */
export function humanTravelLeafWalkPlanTwist(
  rotation: IAutoMovieQuaternion,
): number {
  return turned(0, (2 * Math.atan2(rotation.y, rotation.w) * 180) / Math.PI);
}
