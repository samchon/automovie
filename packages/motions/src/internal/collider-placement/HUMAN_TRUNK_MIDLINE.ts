import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bones a trunk ray is tested against: the midline ones, none with a side.
 */
export const HUMAN_TRUNK_MIDLINE: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "jaw",
];
