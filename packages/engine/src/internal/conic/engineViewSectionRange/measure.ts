import type { IAutoMovieSource, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";

/** Prepare and measure a numeric candidate before admission. */
export function measure(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieViewSection.ISection["shoulders"],
): IAutoMovieSource {
  const value: IAutoMovieSource = AutoMovieEngineViewSectionConic.prepare(
    box,
    shoulders,
  );
  // A quadrature that admits no finite length measures Infinity, which
  // orders after every admitted girth and which `fault` reports.
  value.girth = AutoMovieEngineViewSectionConic.length(value) ?? Infinity;
  return value;
}
