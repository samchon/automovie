import { AutoMovieCoreSolidVector } from "@automovie/core";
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
    AutoMovieCoreSolidVector.dot(m[0], v),
    AutoMovieCoreSolidVector.dot(m[1], v),
    AutoMovieCoreSolidVector.dot(m[2], v),
  ];
}
