import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";

/** The right region of which this left one is the twin, or `undefined` for any other region. */
export function resolveHumanoidSurfaceTwin(
  region: string,
): string | undefined {
  const definition = HUMANOID_SURFACE_REGION_TABLE[region];
  if (definition?.twin !== undefined)
    return definition.direction.x > 0 ? definition.twin : undefined;
  return region.endsWith("Left")
    ? region.replace(/Left$/, "Right")
    : undefined;
}
