import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeasureContourFace64,
} from "@automovie/interface";

import { AutoMovieEngineCurveMath64 as M } from "../../AutoMovieEngineCurveMath64";
import { AutoMovieEngineSolidVector } from "../../AutoMovieEngineSolidVector";

/*
 * Preserve the contour stage's original millimetre and metre area predicates.
 */
export function measureContourFace64(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): IAutoMovieMeasureContourFace64.IResult {
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    M.sub(q, p),
    M.sub(r, p),
  );
  const length: number = Math.hypot(...normal);
  const output: AutoMovieVector3Tuple[] = [p, q, r].map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      M.scale(point, 0.001),
  );
  return {
    millimetresSquared: length,
    metresSquared: Math.hypot(
      ...AutoMovieEngineSolidVector.cross(
        M.sub(output[1], output[0]),
        M.sub(output[2], output[0]),
      ),
    ),
  };
}
