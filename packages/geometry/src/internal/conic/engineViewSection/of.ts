
import { bare } from "./bare";
import { diagonals } from "./diagonals";
import { length } from "./length";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

/** Prepare the source section and its diagonal and girth observations. */
export function of(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieViewSection.ISection {
  const section: IAutoMovieViewSection.ISection = bare(box, shoulders);
  section.diagonals = diagonals(section);
  // A quadrature that admits no finite length measures Infinity, which
  // orders after every admitted girth and which `fault` reports.
  section.girth = length(section) ?? Infinity;
  return section;
}
