
import { length } from "../engineViewSectionConic/length";
import { prepare } from "../engineViewSectionConic/prepare";
import type { IAutoMovieSource } from "../../../geometry/construction/IAutoMovieSource";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/** Prepare and measure a numeric candidate before admission. */
export function measure(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieViewSection.ISection["shoulders"],
): IAutoMovieSource {
  const value: IAutoMovieSource = prepare(box, shoulders);
  // A quadrature that admits no finite length measures Infinity, which
  // orders after every admitted girth and which `fault` reports.
  value.girth = length(value) ?? Infinity;
  return value;
}
