import {
  type AutoMovieVector3Tuple,
  type IAutoMovieMeasureContourFace64,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { scale as scale64 } from "../engineCurveMath64/scale";
import { sub as sub64 } from "../engineCurveMath64/sub";

/** Measure a contour face's area by the millimetre and metre predicates. */
export function measureContourFace64(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): IAutoMovieMeasureContourFace64.IResult {
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    sub64(q, p),
    sub64(r, p),
  );
  const length: number = Math.hypot(...normal);
  const output: AutoMovieVector3Tuple[] = [p, q, r].map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      scale64(point, 0.001),
  );
  return {
    millimetresSquared: length,
    metresSquared: Math.hypot(
      ...AutoMovieEngineSolidVector.cross(
        sub64(output[1], output[0]),
        sub64(output[2], output[0]),
      ),
    ),
  };
}
