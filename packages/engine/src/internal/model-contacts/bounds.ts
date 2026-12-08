import type { IAutoMovieMesh } from "@automovie/interface";

import type { IBoundsResult } from "./IBoundsResult";

/*
 * The componentwise extrema of a mesh's positions.
 */
export function bounds(mesh: IAutoMovieMesh): IBoundsResult {
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < mesh.positions.length; at += 3)
    for (let axis: number = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis]!, mesh.positions[at + axis]!);
      high[axis] = Math.max(high[axis]!, mesh.positions[at + axis]!);
    }
  return { low, high };
}
