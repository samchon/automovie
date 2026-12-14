import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The part of v square to unit n. */
export function humanNeutralTurnPerpendicular(
  v: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.sub(
    v,
    AutoMovieCoreSolidVector.scale(n, AutoMovieCoreSolidVector.dot(v, n)),
  );
}
