import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeasureContourFace64,
} from "@automovie/interface";

import { AutoMovieEngineCurveMath64 } from "../../AutoMovieEngineCurveMath64";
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
    AutoMovieEngineCurveMath64.sub(q, p),
    AutoMovieEngineCurveMath64.sub(r, p),
  );
  const length: number = Math.hypot(...normal);
  const output: AutoMovieVector3Tuple[] = [p, q, r].map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      AutoMovieEngineCurveMath64.scale(point, 0.001),
  );
  return {
    millimetresSquared: length,
    metresSquared: Math.hypot(
      ...AutoMovieEngineSolidVector.cross(
        AutoMovieEngineCurveMath64.sub(output[1], output[0]),
        AutoMovieEngineCurveMath64.sub(output[2], output[0]),
      ),
    ),
  };
}
