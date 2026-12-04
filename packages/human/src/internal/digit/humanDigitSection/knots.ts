import type { IAutoMovieHumanDigitSection } from "@automovie/interface";
import { sampleHumanDigitKnots } from "../sampleHumanDigitKnots";

import { controls } from "./controls";

export function knots(
  shape: IAutoMovieHumanDigitSection.IShape,
  count: number,
): IAutoMovieHumanDigitSection.KnotsResult {
  return sampleHumanDigitKnots(controls(shape, count));
}
