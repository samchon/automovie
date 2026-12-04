import type { IAutoMovieHumanLegSources } from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegSources";

/** Local leg, foot and toe original factories, before trunk or whole-skeleton assembly. */
export namespace AutoMovieHumanLegSources {
  /** Prepare this side without an arm, head, trunk source or complete skeleton. */
  export function create(
    input: IAutoMovieHumanLegSources.IInput,
  ): IAutoMovieHumanLegSources.IOutput {
    return implementation.create(input);
  }
}
