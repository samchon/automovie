import type { IAutoMovieQuarters } from "@automovie/interface";

import { prepare } from "../engineViewSectionConic/prepare";
import { observations } from "./observations";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/**
 * Prepare only the source and its observation partition.
 *
 * Measures stay at zero.
 */
export function bare(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieViewSection.ISection {
  return observations(prepare(box, shoulders));
}
