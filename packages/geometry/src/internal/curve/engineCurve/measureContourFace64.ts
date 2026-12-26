import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieMeasureContourFace64 } from "../../../geometry/curve/IAutoMovieMeasureContourFace64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { scale as scale64 } from "../engineCurveMath64/scale";
import { sub as sub64 } from "../engineCurveMath64/sub";

/** Measure a contour face's area by the millimetre and metre predicates. */
export function measureContourFace64(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): IAutoMovieMeasureContourFace64.IResult {
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    sub64(q, p),
    sub64(r, p),
  );
  const length: number = hypotBinary64(normal[0], normal[1], normal[2]);
  const output: AutoMovieVector3Tuple[] = [p, q, r].map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      scale64(point, 0.001),
  );
  const metresNormal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    sub64(output[1], output[0]),
    sub64(output[2], output[0]),
  );
  return {
    millimetresSquared: length,
    metresSquared: hypotBinary64(
      metresNormal[0],
      metresNormal[1],
      metresNormal[2],
    ),
  };
}
