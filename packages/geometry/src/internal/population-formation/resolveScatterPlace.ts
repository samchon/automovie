import type {
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { strewPlace } from "./strewPlace";

/**
 * Resolve the region sampler for a scatter layout, reusing request-scoped
 * prepared region samplers per `over` object (including `null` for invalid or
 * zero-area regions) without creating seed state or drawing points.
 */
export function resolveScatterPlace(
  layout: IAutoMoviePopulationLayoutScatter,
  prepared?: IPopulationPreparedLayouts,
): ((draw: (salt: number) => number) => IAutoMovieVector3) | null {
  return prepared === undefined ? strewPlace(layout.over) : prepared.region(layout);
}
