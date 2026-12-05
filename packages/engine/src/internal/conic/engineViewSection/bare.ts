import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";

import { observations } from "./observations";

/**
 * Prepare only the source and its observation partition.
 *
 * Measures stay at zero.
 */
export function bare(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieViewSection.ISection {
  return observations(
    AutoMovieEngineViewSectionConic.prepare(box, shoulders),
  );
}
