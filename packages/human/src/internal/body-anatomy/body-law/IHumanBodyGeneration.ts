import type { IAutoMovieHumanBodySources } from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";

/** One invocation of the body law, before any surface request. */
export interface IHumanBodyGeneration {
  readonly type: "generated";
  readonly definition: IHumanBodyDefinition;
  readonly sources: IAutoMovieHumanBodySources.IOriginal;
}
