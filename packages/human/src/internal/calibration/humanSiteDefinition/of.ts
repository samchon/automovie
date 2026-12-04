import type { IAutoMovieHumanSectionSource, IAutoMovieHumanSourceDefinition } from "@automovie/interface";
import { AutoMovieHumanSiteControls } from "../../../generation/AutoMovieHumanSiteControls";

import { publish } from "./publish";

export function of(
  input: IAutoMovieHumanSectionSource,
): IAutoMovieHumanSourceDefinition {
  return publish(AutoMovieHumanSiteControls.prepare(input));
}
