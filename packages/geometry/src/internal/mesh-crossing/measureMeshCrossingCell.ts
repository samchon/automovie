import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";

/**
 * Grid step in metres that orders a target's candidates, the mean of its
 * triangles' largest box extents.
 *
 * A target without extent uses one metre, because any positive step orders it.
 */
export function measureMeshCrossingCell(
  triangles: readonly IMeshCrossingTriangle[],
): number {
  let total: number = 0;
  for (const { low, high } of triangles)
    total += Math.max(
      high[0]! - low[0]!,
      high[1]! - low[1]!,
      high[2]! - low[2]!,
    );
  return total > 0 ? total / triangles.length : 1;
}
