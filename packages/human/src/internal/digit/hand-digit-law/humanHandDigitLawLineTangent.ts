import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(
      humanHandDigitLawLinePoint(d, s + 0.05),
      humanHandDigitLawLinePoint(d, s - 0.05),
    ),
  );
}
