import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanSourceDefinition,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../../internal/calibration/site-definition/humanSiteDefinitionOf";
import { humanSiteDefinitionPublish } from "../../internal/calibration/site-definition/humanSiteDefinitionPublish";

/** Publish a part from its shared original scalar controls; preparation and contact acquisition remain separate. */
export namespace AutoMovieHumanSiteDefinition {
  /** Preserve ordinary source definition while both consumers can explicitly share its preceding mathematical controls. */
  export function of(
    input: IAutoMovieHumanSectionSource,
  ): IAutoMovieHumanSourceDefinition {
    return humanSiteDefinitionOf(input);
  }

  /** Construct the actual original part/view from the same admitted controls, without solving or rebuilding another part. */
  export function publish(
    prepared: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanSourceDefinition {
    return humanSiteDefinitionPublish(prepared);
  }
}
