import type {
  IAutoMovieHumanEarPlace,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_EAR_PLACE_FORWARD } from "./HUMAN_EAR_PLACE_FORWARD";

/**
 * The ear's fore-aft place at the tragion's height.
 *
 * @param head The head's measures, for its length.
 * @returns The rim's front and centre forward of the skull's centre, mm (negative behind it).
 */
export function humanEarPlaceForward(
  head: IAutoMovieHumanHeadIdentity,
): IAutoMovieHumanEarPlace.IForwardResult {
  return {
    front: HUMAN_EAR_PLACE_FORWARD.front * head.length,
    centre: HUMAN_EAR_PLACE_FORWARD.centre * head.length,
  };
}
