import type { IAutoMovieCompilerModel } from "@automovie/interface";

import type { ContentDemand } from "./ContentDemand";

/** Whether a product is computed from the content of a model. */
export function isContentDemand(demand: IAutoMovieCompilerModel.IProduct[1]): demand is ContentDemand {
  switch (demand.type) {
    case "drivenParts":
    case "jointMoment":
    case "jointResistance":
    case "moment":
    case "restExtent":
    case "restLinks":
    case "runningGear":
      return true;
    default:
      return false;
  }
}
