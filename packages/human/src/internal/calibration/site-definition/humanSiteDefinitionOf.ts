import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSourceDefinition,
} from "@automovie/interface";

import { humanSiteControlsPrepare } from "../site-controls/humanSiteControlsPrepare";
import { humanSiteDefinitionPublish } from "./humanSiteDefinitionPublish";

/** Preserve ordinary source definition while both consumers can explicitly share its preceding mathematical controls. */
export function humanSiteDefinitionOf(
  input: IAutoMovieHumanSectionSource,
): IAutoMovieHumanSourceDefinition {
  return humanSiteDefinitionPublish(humanSiteControlsPrepare(input));
}
