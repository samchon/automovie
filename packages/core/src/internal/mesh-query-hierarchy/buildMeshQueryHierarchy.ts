import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

export function buildMeshQueryHierarchy<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
>(entries: T[]): IAutoMovieMeshQueryHierarchy<T> {
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (const entry of entries)
    for (let axis: number = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis]!, entry.low[axis]!);
      high[axis] = Math.max(high[axis]!, entry.high[axis]!);
    }
  if (entries.length <= 12)
    return { type: "leaf", low, high, triangles: entries };
  let axis: number = 0;
  for (let candidate: number = 1; candidate < 3; candidate++)
    if (high[candidate]! - low[candidate]! > high[axis]! - low[axis]!)
      axis = candidate;
  entries.sort((a: T, b: T): number => a.centre[axis]! - b.centre[axis]!);
  const middle: number = Math.floor(entries.length / 2);
  return {
    type: "branch",
    low,
    high,
    left: buildMeshQueryHierarchy(entries.slice(0, middle)),
    right: buildMeshQueryHierarchy(entries.slice(middle)),
  };
}
