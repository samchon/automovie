import type { IAutoMovieCompilerModel } from "@automovie/interface";

import type { ContentDemand } from "./ContentDemand";

const TYPES: Readonly<Record<ContentDemand["type"], true>> = {
  drivenParts: true,
  jointMoment: true,
  jointResistance: true,
  moment: true,
  restExtent: true,
  restLinks: true,
  runningGear: true,
};

/** Whether a product is computed from the content of a model. */
export function isContentDemand(
  demand: IAutoMovieCompilerModel.IProduct[1],
): demand is ContentDemand {
  return Object.hasOwn(TYPES, demand.type);
}
