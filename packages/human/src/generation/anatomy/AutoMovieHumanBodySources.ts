import type { IAutoMovieHumanBodySources } from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../../internal/body-anatomy/body-sources/humanBodySourcesCreate";

/** Direct common anatomical definitions and explicit original-family requests, before tree assembly or raw geometry. */
export namespace AutoMovieHumanBodySources {
  /**
   * Resolve source invocation inputs and expose explicit common/original requests.
   * The same local boundary is prepared only when an actual consumer needs it. No source/property/metadata getter constructs
   * a head, trunk tree or raw chain.
   */
  export function create(
    input: IAutoMovieHumanBodySources.IInput,
  ): IAutoMovieHumanBodySources.IOriginal {
    return humanBodySourcesCreate(
      humanBodyAnatomyPrepare(input.params),
      () => input,
    );
  }
}
