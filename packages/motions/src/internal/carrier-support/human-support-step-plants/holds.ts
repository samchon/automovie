import type { IAutoMovieVector3 } from "@automovie/interface";

import { BEARING as HUMAN_SUPPORT_STEP_PLANTS_BEARING } from "./BEARING";
import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";
import { local as humanSupportStepPlantsLocal } from "./local";

/**
 * Whether a surface bears a point: within its extent and `BEARING` of it.
 * Parameter surface: The surface.
 * Parameter point: The point.
 * Returns: Whether it bears it.
 */
export function holds(
  surface: IHumanSupportStepPlantsSurface,
  point: IAutoMovieVector3,
): boolean {
  const at: IAutoMovieVector3 = humanSupportStepPlantsLocal(surface, point);
  return (
    Math.abs(at.x) <= surface.width / 2 &&
    Math.abs(at.z) <= surface.depth / 2 &&
    Math.abs(at.y) <= HUMAN_SUPPORT_STEP_PLANTS_BEARING
  );
}
