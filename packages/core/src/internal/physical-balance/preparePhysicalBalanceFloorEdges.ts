import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalBalanceFloorEdge } from "./IPhysicalBalanceFloorEdge";

export function preparePhysicalBalanceFloorEdges(
  polygon: readonly IAutoMovieVector3[],
): IPhysicalBalanceFloorEdge[] {
  return polygon.map(
    (a: IAutoMovieVector3, i: number): IPhysicalBalanceFloorEdge => {
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      return { a, dx, dz, denominator: dx * dx + dz * dz };
    },
  );
}
