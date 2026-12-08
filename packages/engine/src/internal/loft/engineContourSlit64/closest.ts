import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourSlit64,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";
import { sub } from "../../curve/engineCurveMath64/sub";

/** Project a point onto a finite segment; a zero-length segment keeps its endpoint. */
export function closest(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): IAutoMovieContourSlit64.IClosestResult {
  const ab: AutoMovieVector3Tuple = sub(b, a);
  const t: number = Math.max(
    0,
    Math.min(
      1,
      AutoMovieEngineSolidVector.dot(sub(p, a), ab) / (AutoMovieEngineSolidVector.dot(ab, ab) || 1),
    ),
  );
  const q: AutoMovieVector3Tuple = add(a, scale(ab, t));
  return { p: q, t, distance: AutoMovieEngineSolidVector.distance(p, q) };
}
