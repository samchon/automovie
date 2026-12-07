import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
    AutoMovieEngineSolidVector.dot(m[0], v),
    AutoMovieEngineSolidVector.dot(m[1], v),
    AutoMovieEngineSolidVector.dot(m[2], v),
  ];
}
