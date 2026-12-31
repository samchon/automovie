import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The one of some places, at least one, that is nearest to another. Of two alike the first counts. */
export function nearestOf(place: IAutoMovieVector3, places: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return places.reduce(
    (best, one) => (AutoMovieGeometryVector3.distance(place, one) < AutoMovieGeometryVector3.distance(place, best)
      ? one
      : best),
  );
}
