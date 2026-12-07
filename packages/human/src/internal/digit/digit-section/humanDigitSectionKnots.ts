import type { IAutoMovieHumanDigitSection } from "@automovie/interface";

import { sampleHumanDigitKnots } from "../sampleHumanDigitKnots";
import { humanDigitSectionControls } from "./humanDigitSectionControls";

/**
 * Points of the section at its knots, `[b, n]`, phase `2 pi m / count`:
 * the uniform cubic B-spline of {@link controls} evaluated where an
 * interpolating consumer reads it back, so the guides' jets survive the
 * interpolation exactly.
 */
export function humanDigitSectionKnots(
  shape: IAutoMovieHumanDigitSection.IShape,
  count: number,
): IAutoMovieHumanDigitSection.KnotsResult {
  return sampleHumanDigitKnots(humanDigitSectionControls(shape, count));
}
