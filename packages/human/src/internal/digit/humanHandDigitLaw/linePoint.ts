import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandDigit } from "@automovie/interface";

export function linePoint(
  d: IAutoMovieHumanHandDigit,
  s: number,
): AutoMovieVector3Tuple {
  return [
    AutoMovieEngineNaturalSpline.evaluate(d.line[0]!, s),
    AutoMovieEngineNaturalSpline.evaluate(d.line[1]!, s),
    AutoMovieEngineNaturalSpline.evaluate(d.line[2]!, s),
  ];
}
