import type {
  IAutoMoviePropBox,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMitredRing } from "../sweep-form/IMitredRing";
import { mitreRings } from "../sweep-form/mitreRings";

/**
 * Enclose each stretch of a run in route order: a round one with a box padded by its radius,
 * another with the box of its outlines at both ends.
 */
export function serviceSegmentSpanBounds(
  segment: IAutoMovieServiceSegment,
): IAutoMoviePropBox[] {
  const spans: IAutoMoviePropBox[] = [];
  if (!("radius" in segment)) {
    const { route, profile } = segment;
    const rings: IMitredRing[] = mitreRings(
      route,
      profile.outline,
      profile.up,
    );
    for (let index: number = 0; index + 1 < rings.length; ++index)
      spans.push(enclose([...rings[index]!.points, ...rings[index + 1]!.points]));
    return spans;
  }
  const pad: number = segment.radius;
  for (let index: number = 0; index + 1 < segment.route.length; ++index) {
    const one: IAutoMovieVector3 = segment.route[index]!;
    const next: IAutoMovieVector3 = segment.route[index + 1]!;
    spans.push({
      min: {
        x: Math.min(one.x, next.x) - pad,
        y: Math.min(one.y, next.y) - pad,
        z: Math.min(one.z, next.z) - pad,
      },
      max: {
        x: Math.max(one.x, next.x) + pad,
        y: Math.max(one.y, next.y) + pad,
        z: Math.max(one.z, next.z) + pad,
      },
    });
  }
  return spans;
}

function enclose(points: readonly IAutoMovieVector3[]): IAutoMoviePropBox {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const point of points) for (const axis of ["x", "y", "z"] as const) {
    min[axis] = Math.min(min[axis], point[axis]);
    max[axis] = Math.max(max[axis], point[axis]);
  }
  return { min, max };
}
