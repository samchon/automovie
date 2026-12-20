import {
  AutoMovieGeometrySurfacePlacementOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePreparedSurfaceFrame,
  IAutoMovieSurfaceFrame,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { representableVector } from "../geometry-admission/representableVector";

const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;
const normalizeSurfaceFrame = AutoMovieGeometrySurfacePlacementOperations.normalizeSurfaceFrame;

export function prepareSurfaceFrame(
  points: readonly IAutoMovieVector3[],
  referenceNormal?: IAutoMovieVector3,
): IAutoMoviePreparedSurfaceFrame {
  if (points.length !== 3)
    throw new Error("Surface preparation requires exactly three points.");

  const first: IAutoMovieVector3 = subtract(points[1], points[0]);
  const second: IAutoMovieVector3 = subtract(points[2], points[0]);

  // Detects overflow of this code's own point differences, not an invalid
  // input.
  if (!representableVector(first) || !representableVector(second))
    throw new Error("Surface point differences overflow.");

  let normal: IAutoMovieVector3 = cross(normalize(first), normalize(second));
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

  // Divide before addition so a representable centroid need not overflow its sum.
  const origin: IAutoMovieVector3 = {
    x: points[0].x / 3 + points[1].x / 3 + points[2].x / 3,
    y: points[0].y / 3 + points[1].y / 3 + points[2].y / 3,
    z: points[0].z / 3 + points[1].z / 3 + points[2].z / 3,
  };
  const basis: IAutoMovieSweepFrame = normalizeSurfaceFrame({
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
  return {
    frame,
    offsets: [offsets[0], offsets[1], offsets[2]] as const,
  };
}
