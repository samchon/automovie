import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigit,
} from "@automovie/interface";

/** A digit's line at a length from its root. */
export function humanHandDigitLawLinePoint(
  d: IAutoMovieHumanHandDigit,
  s: number,
): AutoMovieVector3Tuple {
  return [
    AutoMovieCoreNaturalSpline.evaluate(d.line[0]!, s),
    AutoMovieCoreNaturalSpline.evaluate(d.line[1]!, s),
    AutoMovieCoreNaturalSpline.evaluate(d.line[2]!, s),
  ];
}
