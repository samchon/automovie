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
  if (prepared !== undefined && prepared.layoutPlaces.has(layout)) {
    return prepared.layoutPlaces.get(layout)!;
  }
  const { over } = layout;
  if (prepared !== undefined && prepared.places.has(over)) {
    const place = prepared.places.get(over)!;
    prepared.layoutPlaces.set(layout, place);
    return place;
  }
  const place = strewPlace(over);
  if (prepared !== undefined) {
    prepared.places.set(over, place);
    prepared.layoutPlaces.set(layout, place);
  }
  return place;
}
