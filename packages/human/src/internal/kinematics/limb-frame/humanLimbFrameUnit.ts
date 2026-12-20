import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector along `a`; a zero vector stays zero. */
export function humanLimbFrameUnit(
  a: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.scale(
    a,
    1 / (AutoMovieGeometrySolidVector.norm(a) || 1),
  );
}
