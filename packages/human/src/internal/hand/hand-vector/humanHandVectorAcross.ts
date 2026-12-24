import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The part of a vector across a unit heading, as a unit vector. */
export function humanHandVectorAcross(
  v: AutoMovieVector3Tuple,
  t: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const k: number = AutoMovieGeometrySolidVector.dot(v, t);
  return AutoMovieGeometryVector3.normalizeTuple([
    v[0] - k * t[0],
    v[1] - k * t[1],
    v[2] - k * t[2],
  ]);
}
