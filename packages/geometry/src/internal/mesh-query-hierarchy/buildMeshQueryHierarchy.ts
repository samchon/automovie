import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { MESH_LEAF_SIZE } from "./MESH_LEAF_SIZE";
import { partitionMeshQueryHierarchy } from "./partitionMeshQueryHierarchy";

export function buildMeshQueryHierarchy<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
>(entries: T[]): IAutoMovieMeshQueryHierarchy<T> {
  const n: number = entries.length;
  if (n <= MESH_LEAF_SIZE) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < n; ++i) {
      const entry: T = entries[i]!;
      const el: number[] = entry.low;
      const eh: number[] = entry.high;
      const lx: number = el[0]!;
      const ly: number = el[1]!;
      const lz: number = el[2]!;
      const hx: number = eh[0]!;
      const hy: number = eh[1]!;
      const hz: number = eh[2]!;
      if (lx < minX) minX = lx;
      if (ly < minY) minY = ly;
      if (lz < minZ) minZ = lz;
      if (hx > maxX) maxX = hx;
      if (hy > maxY) maxY = hy;
      if (hz > maxZ) maxZ = hz;
    }
    return {
      type: "leaf",
      low: [minX, minY, minZ],
      high: [maxX, maxY, maxZ],
      triangles: entries,
    };
  }

  return partitionMeshQueryHierarchy<IAutoMovieMeshQueryHierarchy<T>>(
    n,
    (write) => {
      for (let i: number = 0; i < n; ++i) {
        const { low, high, centre } = entries[i]!;
        write(i, low[0]!, low[1]!, low[2]!, high[0]!, high[1]!, high[2]!,
          centre[0]!, centre[1]!, centre[2]!);
      }
    },
    (order, from, to, _, lx, ly, lz, hx, hy, hz) => {
      const triangles: T[] = new Array<T>(to - from);
      for (let i: number = from; i < to; ++i) triangles[i - from] = entries[order[i]!]!;
      return { type: "leaf", low: [lx, ly, lz], high: [hx, hy, hz], triangles };
    },
    (left, right, lx, ly, lz, hx, hy, hz) =>
      ({ type: "branch", low: [lx, ly, lz], high: [hx, hy, hz], left, right }),
  );
}
