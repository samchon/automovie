import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalBalanceFloorEdge } from "./IPhysicalBalanceFloorEdge";
import { preparePhysicalBalanceFloorEdges } from "./preparePhysicalBalanceFloorEdges";

export function preparePhysicalBalanceNearest(
  polygon: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  if (polygon.length === 1) {
    const { x, z } = polygon[0]!;
    return (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x,
      y: point.y,
      z,
    });
  }
  const edges: IPhysicalBalanceFloorEdge[] = preparePhysicalBalanceFloorEdges(
    polygon,
  );
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    let inside: boolean = edges.length >= 3;
    let best: IAutoMovieVector3 = { ...point };
    let distance: number = Infinity;
    for (const { a, dx, dz, denominator } of edges) {
      const u: number =
        denominator === 0
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                ((point.x - a.x) * dx + (point.z - a.z) * dz) / denominator,
              ),
            );
      const x: number = a.x + dx * u;
      const z: number = a.z + dz * u;
      const gap: number = Math.hypot(point.x - x, point.z - z);
      if (gap < distance) {
        distance = gap;
        best = { x, y: point.y, z };
      }
      if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
    }
    return inside ? { ...point } : best;
  };
}
