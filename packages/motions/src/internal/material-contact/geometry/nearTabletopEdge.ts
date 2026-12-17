import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

export function nearTabletopEdge(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): boolean {
  return AutoMovieCoreVector3.distance(a, b) <= AutoMovieCoreFilmTolerance.SITE;
}
