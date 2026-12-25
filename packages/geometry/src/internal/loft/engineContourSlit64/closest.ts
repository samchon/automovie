import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourSlit64 } from "../../../geometry/curve/IAutoMovieContourSlit64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";
import { sub } from "../../curve/engineCurveMath64/sub";
import { segmentShare } from "../../segment-geometry/segmentShare";

/** Project a point onto a finite segment; a zero-length segment keeps its endpoint. */
export function closest(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): IAutoMovieContourSlit64.IClosestResult {
  const ab: AutoMovieVector3Tuple = sub(b, a);
  const t: number = segmentShare(
    AutoMovieGeometrySolidVector.dot(sub(p, a), ab),
    AutoMovieGeometrySolidVector.dot(ab, ab),
  );
  const q: AutoMovieVector3Tuple = add(a, scale(ab, t));
  return { p: q, t, distance: AutoMovieGeometrySolidVector.distance(p, q) };
}
