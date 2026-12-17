import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_BODY_PLACES_CERVICALE } from "./HUMAN_BODY_PLACES_CERVICALE";

/**
 * Cervicale's skin forward of the ankles' midpoint.
 *
 * @param measures A person's resolved measures, for stature.
 * @returns Forward offset, mm (negative: behind).
 */
export function humanBodyPlacesCervicale(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  return HUMAN_BODY_PLACES_CERVICALE * measures.stature;
}
