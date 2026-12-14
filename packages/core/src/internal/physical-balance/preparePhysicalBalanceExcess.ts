import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalBalanceFloorEdge } from "./IPhysicalBalanceFloorEdge";
import { preparePhysicalBalanceFloorEdges } from "./preparePhysicalBalanceFloorEdges";

export function preparePhysicalBalanceExcess(
  polygon: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  const edges: IPhysicalBalanceFloorEdge[] = preparePhysicalBalanceFloorEdges(
    polygon,
  );
  return (point: IAutoMovieVector3): number => {
    let inside: boolean = edges.length >= 3;
    let outside: number = Infinity;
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
      outside = Math.min(
        outside,
        Math.hypot(point.x - a.x - dx * u, point.z - a.z - dz * u),
      );
      if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
    }
    return inside ? 0 : outside;
  };
}
