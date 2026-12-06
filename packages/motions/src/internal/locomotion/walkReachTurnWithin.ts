import { AutoMovieEngineMath } from "@automovie/engine";

import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";

/**
 * The heading a band holds another inside itself, degrees.
 */
export function walkReachTurnWithin(
  yaw: number,
  own: IWalkReachTurnBand | undefined,
): number {
  if (own === undefined) return yaw;
  const turned: number = AutoMovieEngineMath.wrapDegrees(yaw - own.heading);
  return Math.abs(turned) > own.half
    ? yaw - (turned - (Math.sign(turned) * WALK_REACH_TWIST) / own.weight)
    : yaw;
}
