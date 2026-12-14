import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";

/** Clamp a world Z coordinate to a grid row. */
export function row(grid: IBuiltRouteFloorGrid, z: number): number {
  return Math.min(
    grid.rows - 1,
    Math.max(0, Math.floor((z - grid.z) / grid.size)),
  );
}
