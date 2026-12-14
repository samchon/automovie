import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFreeSurfaceAtPoint } from "./IFreeSurfaceAtPoint";

/**
 * Prepare the free-surface elevation of one fluid domain under a world point, or
 * `null` when that domain cannot answer for the point at all.
 *
 * Read from the authored bed and depth rather than from a solve: a binding is a
 * statement about the design, and integrating a pond to decide whether a reed
 * is planted in it would make the answer depend on a shot second nobody named.
 *
 * A point outside the lattice or a cell missing either sample has no stated
 * free surface.
 */
export function prepareFreeSurfaceAt(
  domain: IAutoMovieFluidDomain,
): (point: IFreeSurfaceAtPoint) => number | null {
  const { origin, cellX, cellZ, columns, rows }: typeof domain.grid =
    domain.grid;
  return (point: IFreeSurfaceAtPoint): number | null => {
    const column: number = Math.floor((point.x - origin.x) / cellX);
    const row: number = Math.floor((point.z - origin.z) / cellZ);
    if (column < 0 || column >= columns) return null;
    if (row < 0 || row >= rows) return null;
    const cell: number = row * columns + column;
    const bed: number | undefined = domain.bed[cell];
    const depth: number | undefined = domain.depth[cell];
    return bed === undefined || depth === undefined
      ? null
      : origin.y + bed + depth;
  };
}
