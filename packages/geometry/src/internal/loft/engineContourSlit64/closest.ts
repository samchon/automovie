import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourSlit64 } from "../../../geometry/curve/IAutoMovieContourSlit64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { slitCoordinate } from "./slitCoordinate";
import { slitShare } from "./slitShare";

/** Project a point onto a finite segment. A zero-length segment keeps its endpoint. */
export function closest(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): IAutoMovieContourSlit64.IClosestResult {
  const t = slitShare(p, a, b);
  const q: AutoMovieVector3Tuple = [
    slitCoordinate(a[0], b[0], t),
    slitCoordinate(a[1], b[1], t),
    slitCoordinate(a[2], b[2], t),
  ];
  return { p: q, t, distance: AutoMovieGeometrySolidVector.distance(p, q) };
}
