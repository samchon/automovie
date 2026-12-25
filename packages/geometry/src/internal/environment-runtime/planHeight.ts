import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import type { IPlanSlope } from "./IPlanSlope";

/** Read a slope at a point of the plan. */
export function planHeight(
  { x, z, at }: IPlanSlope,
  p: IAutoMovieEnvironmentPlanPoint,
): number {
  return x * p.x + z * p.z + at;
}
