import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigit,
} from "@automovie/interface";

import { humanHandDigitLawLinePoint } from "./humanHandDigitLawLinePoint";

/** A digit's unit tangent toward its tip. */
export function humanHandDigitLawLineTangent(
  d: IAutoMovieHumanHandDigit,
  s: number,
): AutoMovieVector3Tuple {
  return AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(
      humanHandDigitLawLinePoint(d, s + 0.05),
      humanHandDigitLawLinePoint(d, s - 0.05),
    ),
  );
}
