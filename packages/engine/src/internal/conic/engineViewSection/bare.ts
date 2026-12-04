import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";

import { observations } from "./observations";

export function bare(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieViewSection.ISection {
  return observations(
    AutoMovieEngineViewSectionConic.prepare(box, shoulders),
  );
}
