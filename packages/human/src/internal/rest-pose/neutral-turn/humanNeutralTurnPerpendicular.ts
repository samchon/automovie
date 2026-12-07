import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";


/** The part of v square to unit n. */
export function humanNeutralTurnPerpendicular(
  v: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.sub(
    v,
    AutoMovieEngineSolidVector.scale(n, AutoMovieEngineSolidVector.dot(v, n)),
  );
}
