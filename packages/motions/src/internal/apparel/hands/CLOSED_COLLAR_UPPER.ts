import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { CLOSED_COLLAR_HEAD } from "./CLOSED_COLLAR_HEAD";

/**
 * The bones a closed collar's rim must clear while it travels over the head
 * and the upper torso.
 */
export const CLOSED_COLLAR_UPPER: readonly AutoMovieHumanoidBone[] = [
  ...CLOSED_COLLAR_HEAD,
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
];
