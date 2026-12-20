import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** Matrix times a vector. */
export function humanSegmentFrameMultiplyVector(
  m: AutoMovieMatrix3Tuple,
  v: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    AutoMovieGeometrySolidVector.dot(m[0], v),
    AutoMovieGeometrySolidVector.dot(m[1], v),
    AutoMovieGeometrySolidVector.dot(m[2], v),
  ];
}
