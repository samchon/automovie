import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import { HUMANOID_SURFACE_REGION_TABLE } from "../kinematics/surface-regions/HUMANOID_SURFACE_REGION_TABLE";

export function resolveHumanoidSurfaceRayed(
  region: AutoMovieHumanoidRegion,
): boolean {
  return HUMANOID_SURFACE_REGION_TABLE[region] !== undefined;
}
