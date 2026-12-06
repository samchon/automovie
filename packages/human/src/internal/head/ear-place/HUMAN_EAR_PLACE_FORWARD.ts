import type { IAutoMovieHumanEarPlace } from "@automovie/interface";

/**
 * The ear's fore-aft place at the tragion's height, forward of the skull's
 * centre (the midpoint of the midline's front and back where they stand
 * farthest apart) per head length: the rim's most anterior point and the
 * mean of the rim's points. Estimated from the private reference set; no
 * published source found: `test_human_estimate_nasion_ear` reads -0.0996
 * (SD 0.0068) and -0.1406 (SD 0.0215) on eight ears of four people.
 */
export const HUMAN_EAR_PLACE_FORWARD: IAutoMovieHumanEarPlace.IForward = {
  front: -0.0996,
  centre: -0.1406,
};
