import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalStanceSwingReachEdge } from "./IPhysicalStanceSwingReachEdge";
import type { IPhysicalStanceSwingReachMean } from "./IPhysicalStanceSwingReachMean";

export function preparePhysicalStanceSwingReach(
  polygon: readonly IAutoMovieVector3[],
): (from: IAutoMovieVector3, direction: IAutoMovieVector3) => number {
  const mean: IPhysicalStanceSwingReachMean = {
    x: polygon.reduce((sum, p) => sum + p.x, 0) / polygon.length,
    z: polygon.reduce((sum, p) => sum + p.z, 0) / polygon.length,
  };
  const edges: IPhysicalStanceSwingReachEdge[] = [];
  for (let i: number = 0; i < polygon.length; i++) {
    const a: IAutoMovieVector3 = polygon[i]!;
    const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const span: number = Math.hypot(b.x - a.x, b.z - a.z);
    if (span <= 1e-12) continue;

    // The edge's outward unit normal: away from the vertices' mean.
    let nx: number = (b.z - a.z) / span;
    let nz: number = -(b.x - a.x) / span;
    if (nx * (mean.x - a.x) + nz * (mean.z - a.z) > 0) {
      nx = -nx;
      nz = -nz;
    }
    edges.push({ a, nx, nz });
  }
  return (from: IAutoMovieVector3, direction: IAutoMovieVector3): number => {
    const length: number = Math.hypot(direction.x, direction.z);
    if (polygon.length < 3 || length <= 0) return 0;
    const dx: number = direction.x / length;
    const dz: number = direction.z / length;
    let best: number = Infinity;
    for (const { a, nx, nz } of edges) {
      const slack: number = nx * (a.x - from.x) + nz * (a.z - from.z);
      if (slack < -1e-9) return 0;
      const rate: number = nx * dx + nz * dz;
      if (rate > 0) best = Math.min(best, Math.max(0, slack) / rate);
    }
    return best === Infinity ? 0 : best;
  };
}
