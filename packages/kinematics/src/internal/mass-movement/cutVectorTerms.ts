import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassSpan } from "./IMassSpan";
import { cutCurveNumbers } from "./cutCurveNumbers";

/** Power coefficients of a vector on the unit interval of one smooth piece. */
export function cutVectorTerms(
  curve: IAutoMovieStagedCurve,
  span: IMassSpan,
): readonly IAutoMovieVector3[] {
  const [x, y, z] = cutCurveNumbers(curve, span);
  let scale = 1;
  const terms: IAutoMovieVector3[] = [];
  for (let degree = 0; degree < 4; ++degree) {
    terms.push({
      x: scale * x![degree]!,
      y: scale * y![degree]!,
      z: scale * z![degree]!,
    });
    scale *= span.end - span.begin;
  }
  return terms;
}
