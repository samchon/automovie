import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";


export function resolveHumanoidSurfaceRayed(
  region: string,
): boolean {
  return HUMANOID_SURFACE_REGION_TABLE[region] !== undefined;
}
