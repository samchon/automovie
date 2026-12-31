import type { IPlanEntry } from "./IPlanEntry";

export function planEntry(
  index: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): IPlanEntry {
  return {
    index,
    low: [minX, 0, minZ],
    high: [maxX, 0, maxZ],
    centre: [minX / 2 + maxX / 2, 0, minZ / 2 + maxZ / 2],
  };
}
