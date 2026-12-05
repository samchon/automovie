import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Distance between two points. */
export function humanNeutralTurnLength(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return Math.hypot(...AutoMovieEngineSolidVector.sub(a, b));
}
