import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector along `a`; a zero vector stays zero. */
export function humanLimbFrameUnit(
  a: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.scale(
    a,
    1 / (AutoMovieCoreSolidVector.norm(a) || 1),
  );
}
