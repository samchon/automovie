import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";

/** Whether a region lies in the middle of the body, and so has no twin. */
export function resolveHumanoidSurfaceMedian(
  region: string,
): boolean {
  return (
    !region.endsWith("Left") &&
    !region.endsWith("Right") &&
    HUMAN_SURFACE_REGION_TABLE[region]?.twin === undefined
  );
}
