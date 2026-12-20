import type {
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { segmentShare } from "../segment-geometry/segmentShare";

/** Measure the squared distance to the closest point of a service route. */
export function routeDistanceSquared(
  segment: IAutoMovieServiceSegment,
  point: IAutoMovieVector3,
): number {
  let best: number = Number.POSITIVE_INFINITY;
  for (let index: number = 0; index + 1 < segment.route.length; ++index) {
    const one: IAutoMovieVector3 = segment.route[index]!;
    const next: IAutoMovieVector3 = segment.route[index + 1]!;
    const dx: number = next.x - one.x;
    const dy: number = next.y - one.y;
    const dz: number = next.z - one.z;
    const t: number = segmentShare(
      (point.x - one.x) * dx + (point.y - one.y) * dy + (point.z - one.z) * dz,
      dx * dx + dy * dy + dz * dz,
    );
    const ex: number = one.x + dx * t - point.x;
    const ey: number = one.y + dy * t - point.y;
    const ez: number = one.z + dz * t - point.z;
    best = Math.min(best, ex * ex + ey * ey + ez * ez);
  }
  return best;
}
