import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_BODY_PLACES_CERVICALE } from "../../internal/body-anatomy/body-places/HUMAN_BODY_PLACES_CERVICALE";
import { HUMAN_BODY_PLACES_PERINEUM } from "../../internal/body-anatomy/body-places/HUMAN_BODY_PLACES_PERINEUM";
import { humanBodyPlacesCervicale } from "../../internal/body-anatomy/body-places/humanBodyPlacesCervicale";
import { humanBodyPlacesPerineum } from "../../internal/body-anatomy/body-places/humanBodyPlacesPerineum";

/**
 * The body frame's forward places of cervicale and the perineum, relative to
 * the midpoint of the two ankles, standing: where the back profile and the
 * trunk's lower pole stand over the feet.
 *
 * The means of MakeHuman's average woman and man
 * (`src/executable/convertHumanBodyShape.ts`): the median skin behind the neck's
 * joint, and the middle of the median chord of the lowest section that joins
 * both thighs, each ahead of the ankle joints over stature.
 */
export namespace AutoMovieHumanBodyPlaces {
  /** Cervicale's skin forward of the ankles' midpoint, per stature (negative: behind). */
  export const CERVICALE = HUMAN_BODY_PLACES_CERVICALE;

  /** The perineum forward of the ankles' midpoint, per stature. */
  export const PERINEUM = HUMAN_BODY_PLACES_PERINEUM;

  /**
   * Cervicale's skin forward of the ankles' midpoint.
   *
   * @param measures A person's resolved measures, for stature.
   * @returns Forward offset, mm (negative: behind).
   */
  export function cervicale(measures: IAutoMovieHumanBodyMeasures): number {
    return humanBodyPlacesCervicale(measures);
  }

  /**
   * The perineum forward of the ankles' midpoint.
   *
   * @param measures A person's resolved measures, for stature.
   * @returns Forward offset, mm.
   */
  export function perineum(measures: IAutoMovieHumanBodyMeasures): number {
    return humanBodyPlacesPerineum(measures);
  }
}
