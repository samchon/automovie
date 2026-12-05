import type { BuildingTarget } from "./BuildingTarget";

/**
 * How a building target kind is named in a refusal.
 */
export const BUILDING_TARGET_LABELS: Readonly<Record<BuildingTarget["kind"], string>> =
  {
    space: "logical space",
    element: "building element",
    boundary: "boundary",
    opening: "opening",
    surface: "support surface",
  };
