import type { IAutoMovieVector3 } from "@automovie/interface";

import { clipPlanarPolygonEdge } from "./clipPlanarPolygonEdge";

/**
 * Clip a floor polygon to the side of `point` that `normal` points to, read on
 * the XZ plane. A crossing keeps the height of its edge's first end.
 */
export function clipFloorPolygon(
  polygon: readonly IAutoMovieVector3[],
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return clipPlanarPolygonEdge(
    polygon,
    (q: IAutoMovieVector3): number =>
      (q.x - point.x) * normal.x + (q.z - point.z) * normal.z,
    0,
    (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      sa: number,
      sb: number,
    ): IAutoMovieVector3 => {
      const t: number = sa / (sa - sb);
      return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t };
    },
  );
}
