import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidRegion } from "@automovie/interface";

const HUMANOID_SURFACE_REGION_TABLE = AutoMovieGeometryKinematicsOperations.HUMANOID_SURFACE_REGION_TABLE;

export function resolveHumanoidSurfaceRayed(
  region: AutoMovieHumanoidRegion,
): boolean {
  return HUMANOID_SURFACE_REGION_TABLE[region] !== undefined;
}
