import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_BODY_PLACES_PERINEUM } from "./HUMAN_BODY_PLACES_PERINEUM";

/**
 * The perineum forward of the ankles' midpoint.
 *
 * @param measures A person's resolved measures, for stature.
 * @returns Forward offset, mm.
 */
export function humanBodyPlacesPerineum(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  return HUMAN_BODY_PLACES_PERINEUM * measures.stature;
}
