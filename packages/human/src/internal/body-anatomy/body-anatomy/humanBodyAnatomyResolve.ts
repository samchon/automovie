import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "./humanBodyAnatomyPrepare";

/** Resolve the person's body measures in world millimetres and percent. */
export function humanBodyAnatomyResolve(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyMeasures {
  return humanBodyAnatomyPrepare(params, undefined, "measures");
}
