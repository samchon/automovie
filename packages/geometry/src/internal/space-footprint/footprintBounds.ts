import type { IPlanEntry } from "./IPlanEntry";
import { planEntry } from "./planEntry";

export function footprintBounds(
  index: number,
  edges: readonly IPlanEntry[],
): IPlanEntry {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const { low, high } of edges) {
    minX = Math.min(minX, low[0]!);
    minZ = Math.min(minZ, low[2]!);
    maxX = Math.max(maxX, high[0]!);
    maxZ = Math.max(maxZ, high[2]!);
  }
  return planEntry(index, minX, maxX, minZ, maxZ);
}
