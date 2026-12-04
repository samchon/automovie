import type { IAutoMovieHumanSectionSource, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { loft } from "./loft";

export function create(
  input: IAutoMovieHumanSectionSource,
): IAutoMovieHumanSourceRealization {
  return loft(AutoMovieHumanSiteDefinition.of(input));
}
