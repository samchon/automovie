import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { SHOULDERS } from "./SHOULDERS";

/**
 * The head, neck and shoulders that bracket the whole descent.
 */
export const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...SHOULDERS,
  "neck",
  "head",
];
