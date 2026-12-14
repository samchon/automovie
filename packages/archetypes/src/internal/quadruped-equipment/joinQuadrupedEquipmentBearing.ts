import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";

/**
 * Coincident axes already join; every positive connecting span is a real rod.
 */
export function joinQuadrupedEquipmentBearing(
  plan: IQuadrupedEquipmentPlan,
  id: string,
  radius: number,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  color: string,
  clearance: number,
): boolean {
  if (
    AutoMovieCoreVector3.length(AutoMovieCoreVector3.subtract(to, from)) >
    0
  )
    return plan.rod(id, radius, from, to, color, clearance);
  return true;
}
