import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { ITerrainGradePath } from "./ITerrainGradePath";
import type { ITerrainGradeSegment } from "./ITerrainGradeSegment";
import { projectTerrainSegment } from "./projectTerrainSegment";

/**
 * Distance and plateau-aware height at the closest point of a centerline.
 *
 * @param point The plan point, world XZ under the planar X/Y names.
 * @param path The resolved path.
 * @returns The distance to the centerline, metres, and the grade's height
 *   there, level over each landing and linear between them.
 */
export function measureTerrainPathGrade(
  point: IAutoMoviePlanarPoint,
  path: ITerrainGradePath,
): [number, number] {
  let distance: number = Infinity;
  let height: number = path.points[0]!.y;
  for (const segment of path.segments) {
    const { from, to, length, fromLanding, toLanding }: ITerrainGradeSegment =
      segment;
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    const along: number = projectTerrainSegment(
      point.x - from.x,
      point.y - from.z,
      dx,
      dz,
      length,
    );
    const candidate: number = Math.hypot(
      point.x - from.x - (dx / length) * along,
      point.y - from.z - (dz / length) * along,
    );
    if (candidate >= distance) continue;
    distance = candidate;
    const progress: number = Math.max(
      0,
      Math.min(1, (along - fromLanding) / (length - fromLanding - toLanding)),
    );
    height = from.y * (1 - progress) + to.y * progress;
  }
  return [distance, height];
}
