import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";

/**
 * Visit every grid cell holding a point within `reach` of segment a-b, plus a
 * few more, from `a`'s side toward `b`'s, until `visit` answers false.
 *
 * A point within `reach` of the segment lies within `reach` of some segment
 * point. In the point's column that segment point has an `x` within `reach` of
 * the column, so its `z` lies between the segment's heights at the ends of
 * that widened span; the point's row lies within `reach` of those. The rows
 * visited per column are exactly that band, widened by the margin. Columns
 * and rows past the grid are clamped onto its border, which only adds cells.
 */
export function visitBuiltRouteFloorGridCells(
  grid: IBuiltRouteFloorGrid,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  reach: number,
  visit: (cell: number) => boolean,
): boolean {
  const widen: number = reach + grid.margin;
  const lowX: number = Math.min(a.x, b.x);
  const highX: number = Math.max(a.x, b.x);
  const first: number = column(grid, lowX - widen);
  const last: number = column(grid, highX + widen);
  const rightward: boolean = a.x <= b.x;
  const upward: boolean = a.z <= b.z;
  for (let step: number = 0; step <= last - first; ++step) {
    const c: number = rightward ? first + step : last - step;
    const from: number = Math.max(lowX, grid.x + c * grid.size - widen);
    const to: number = Math.min(highX, grid.x + (c + 1) * grid.size + widen);
    let lowZ: number = Math.min(a.z, b.z);
    let highZ: number = Math.max(a.z, b.z);
    if (a.x !== b.x && from <= to) {
      const zFrom: number = a.z + ((b.z - a.z) * (from - a.x)) / (b.x - a.x);
      const zTo: number = a.z + ((b.z - a.z) * (to - a.x)) / (b.x - a.x);
      lowZ = Math.min(zFrom, zTo);
      highZ = Math.max(zFrom, zTo);
    }
    const bottom: number = row(grid, lowZ - widen);
    const top: number = row(grid, highZ + widen);
    for (let rise: number = 0; rise <= top - bottom; ++rise) {
      const r: number = upward ? bottom + rise : top - rise;
      if (!visit(r * grid.columns + c)) return false;
    }
  }
  return true;
}

/** Clamp a world X coordinate to a grid column. */
function column(grid: IBuiltRouteFloorGrid, x: number): number {
  return Math.min(
    grid.columns - 1,
    Math.max(0, Math.floor((x - grid.x) / grid.size)),
  );
}

/** Clamp a world Z coordinate to a grid row. */
function row(grid: IBuiltRouteFloorGrid, z: number): number {
  return Math.min(
    grid.rows - 1,
    Math.max(0, Math.floor((z - grid.z) / grid.size)),
  );
}
