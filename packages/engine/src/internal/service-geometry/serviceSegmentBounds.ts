import type {
  IAutoMoviePropBox,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Enclose a service route with one radius-padded box. */
export function serviceSegmentBounds(
  segment: IAutoMovieServiceSegment,
): IAutoMoviePropBox {
  const first: IAutoMovieVector3 = segment.route[0];
  if (first === undefined)
    throw new Error(
      `service segment "${segment.id}" has no route to take a bound from`,
    );
  const min: IAutoMovieVector3 = {
    x: first.x,
    y: first.y,
    z: first.z,
  };
  const max: IAutoMovieVector3 = {
    x: first.x,
    y: first.y,
    z: first.z,
  };
  for (const point of segment.route)
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  return {
    min: {
      x: min.x - segment.radius,
      y: min.y - segment.radius,
      z: min.z - segment.radius,
    },
    max: {
      x: max.x + segment.radius,
      y: max.y + segment.radius,
      z: max.z + segment.radius,
    },
  };
}
