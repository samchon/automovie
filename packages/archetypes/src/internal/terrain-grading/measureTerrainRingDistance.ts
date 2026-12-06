import { AutoMovieEnginePlanarGeometry } from "@automovie/engine";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { projectTerrainSegment } from "./projectTerrainSegment";

/**
 * Unsigned distance to a closed polygon, including zero over its interior.
 *
 * @param point The plan point, world XZ under the planar X/Y names.
 * @param outline The closed ring, its last vertex joined to its first.
 * @returns Zero inside the ring, else the distance to its nearest edge, metres.
 */
export function measureTerrainRingDistance(
  point: IAutoMoviePlanarPoint,
  outline: readonly IAutoMoviePlanarPoint[],
): number {
  if (AutoMovieEnginePlanarGeometry.pointInPolygon(point, outline)) return 0;
  let distance: number = Infinity;
  let a: IAutoMoviePlanarPoint | undefined = outline.at(-1);
  for (const b of outline) {
    if (a !== undefined) {
      const dx: number = b.x - a.x;
      const dy: number = b.y - a.y;
      const length: number = Math.hypot(dx, dy);
      const along: number = projectTerrainSegment(
        point.x - a.x,
        point.y - a.y,
        dx,
        dy,
        length,
      );
      distance = Math.min(
        distance,
        Math.hypot(
          point.x - a.x - (dx / length) * along,
          point.y - a.y - (dy / length) * along,
        ),
      );
    }
    a = b;
  }
  return distance;
}
