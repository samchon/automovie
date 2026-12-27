import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The one of some places, at least one, that is nearest to another. Of two alike the first counts. */
export function nearestOf(place: Vector, places: readonly Vector[]): Vector {
  return places.reduce(
    (best, one) => (V.distance(place, one) < V.distance(place, best)
      ? one
      : best),
  );
}
