import type {
  IAutoMovieOrientedPlane,
  IAutoMoviePreparedSurfaceFrame,
  IAutoMovieSurfaceFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { representableVector } from "../geometry-admission/representableVector";
import {
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ISurfaceNormalFit } from "./ISurfaceNormalFit";
import { fitSurfaceNormal } from "./fitSurfaceNormal";
import { normalizeSurfaceFrame } from "./normalizeSurfaceFrame";

/**
 * Prepare three or more finite metre points for rigid placement. Their
 * centroid is the origin and point 0 to point 1, laid into the plane, is
 * forward. Three noncollinear points give their own plane, more give the plane
 * with the least squared distance to them; points that spread over no single
 * plane refuse. The normal faces the side from which the order runs counter
 * clockwise. Optional referenceNormal chooses its sign instead, and is
 * required when the order encloses no area; a zero or exactly perpendicular
 * reference refuses. It does not tilt the plane. The result owns its coordinates
 * independently of subsequent input edits. Inputs whose differences or
 * coordinates overflow refuse; near-collinearity remains a binary64
 * conditioning limit.
 */
export function prepareSurfaceFrame(
  points: readonly IAutoMovieVector3[],
  referenceNormal?: IAutoMovieVector3,
): IAutoMoviePreparedSurfaceFrame {
  if (points.length < 3)
    throw new Error("Surface preparation requires at least three points.");
  const edges: IAutoMovieVector3[] = points
    .slice(1)
    .map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        subtract(point, points[0]!),
    );
  // Detects overflow of this code's own point differences, not an invalid
  // input.
  if (!edges.every(representableVector))
    throw new Error("Surface point differences overflow.");
  const first: IAutoMovieVector3 = edges[0]!;
  // Divide before addition so a representable centroid need not overflow its sum.
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const point of points) {
    origin.x += point.x / points.length;
    origin.y += point.y / points.length;
    origin.z += point.z / points.length;
  }
  let normal: IAutoMovieVector3;
  if (points.length === 3)
    normal = cross(normalize(first), normalize(edges[1]!));
  else {
    const fit: ISurfaceNormalFit | undefined = fitSurfaceNormal(
      points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
        subtract(point, origin),
      ),
    );
    if (fit === undefined)
      throw new Error("Surface points spread over no single plane.");
    if (!fit.wound && referenceNormal === undefined)
      throw new Error(
        "Surface points in an order without a winding need a reference normal.",
      );
    normal = fit.normal;
  }
  if (referenceNormal !== undefined) {
    if (length(referenceNormal) === 0)
      throw new Error("Surface reference normal must be nonzero.");

    const alignment: number = dot(
      normalize(normal),
      normalize(referenceNormal),
    );
    if (alignment === 0)
      throw new Error("Surface reference normal cannot select a normal sign.");
    if (alignment < 0) normal = scale(normal, -1);
  }

  const basis: IAutoMovieOrientedPlane = normalizeSurfaceFrame({
    origin,
    forward: first,
    normal,
  });
  const offsets: IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const delta: IAutoMovieVector3 = subtract(
        point,
        origin,
      );
      const offset: IAutoMovieVector3 = {
        x: dot(delta, basis.x),
        y: dot(delta, basis.y),
        z: dot(delta, basis.normal),
      };
      // Detects overflow of this code's own projection, not an invalid input.
      if (!representableVector(offset))
        throw new Error("Surface offsets overflow.");
      return offset;
    },
  );
  const frame: IAutoMovieSurfaceFrame = {
    origin: basis.origin,
    forward: basis.x,
    normal: basis.normal,
  };
  return { frame, offsets };
}
