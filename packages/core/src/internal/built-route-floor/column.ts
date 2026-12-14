import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";

/** Clamp a world X coordinate to a grid column. */
export function column(grid: IBuiltRouteFloorGrid, x: number): number {
  return Math.min(
    grid.columns - 1,
    Math.max(0, Math.floor((x - grid.x) / grid.size)),
  );
}
