import type {
  IAutoMovieConstraintError,
  IAutoMoviePropBox,
  IAutoMovieResult,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { serviceSegmentSpanBounds } from "./serviceSegmentSpanBounds";

/** Enclose a service run with one box: its route padded by the radius, or its outlines. */
export function serviceSegmentBounds(
  segment: IAutoMovieServiceSegment,
): IAutoMovieResult<IAutoMoviePropBox, IAutoMovieConstraintError, null> {
  const first: IAutoMovieVector3 | undefined = segment.route[0];
  if (first === undefined)
    return {
      success: false,
      value: null,
      errors: [{
        domain: "constraint",
        kind: "range",
        severity: "error",
        path: "$service.segment.route",
        value: segment.route,
        expected: "At least one point to bound.",
        reason: `service segment "${segment.id}" has no route to take a bound from`,
        fix: "Supply the points of the service segment's route.",
      }],
    };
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
  let radius: number = 0;
  // A radius below zero encloses nothing beyond the centre line.
  if ("radius" in segment) radius = Math.max(0, segment.radius);
  else for (const span of serviceSegmentSpanBounds(segment)) for (
    const axis of
    ["x", "y", "z"] as const
  ) {
    min[axis] = Math.min(min[axis], span.min[axis]);
    max[axis] = Math.max(max[axis], span.max[axis]);
  }
  // Padding extreme route bounds by the radius can overflow to Infinity.
  if ([min.x, min.y, min.z, max.x, max.y, max.z].some(
    (value) => Math.abs(value) + radius === Infinity,
  )) return {
    success: false, value: null, errors: [{
      domain: "constraint", kind: "range", severity: "error", path: "$service.segment.route",
      value: segment.route, expected: "Finite bounds padded by the radius",
      reason: "The segment cannot be enclosed by a finite padded box.",
      fix: "Use finite coordinates and a radius that fits the coordinate range.",
    }],
  };
  return {
    success: true,
    value: {
      min: {
        x: min.x - radius,
        y: min.y - radius,
        z: min.z - radius,
      },
      max: {
        x: max.x + radius,
        y: max.y + radius,
        z: max.z + radius,
      },
    },
  };
}
