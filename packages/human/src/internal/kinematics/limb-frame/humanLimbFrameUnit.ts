import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector along `a`; a zero vector stays zero. */
export function humanLimbFrameUnit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.scale(
    a,
    1 / (AutoMovieEngineSolidVector.norm(a) || 1),
  );
}
