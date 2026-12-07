import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../site-definition/humanSiteDefinitionOf";
import { humanSiteViewPartLoft } from "./humanSiteViewPartLoft";

/**
 * Build and loft a part from its sites.
 *
 * @param input The axis, the sites, the pole and the sampling.
 * @returns The part, its loft and the diagnostics.
 */
export function humanSiteViewPartCreate(
  input: IAutoMovieHumanSectionSource,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanSiteDefinitionOf(input));
}
