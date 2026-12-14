import type { IAutoMovieHumanEar } from "@automovie/interface";

import { HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION } from "./HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION";

/**
 * The concha's depth inside the rim.
 *
 * @param ear The ear's measures.
 * @returns Depth from the rim inward, mm.
 */
export function humanEarPlaceConcha(ear: IAutoMovieHumanEar): number {
  return HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION * ear.protrusion;
}
