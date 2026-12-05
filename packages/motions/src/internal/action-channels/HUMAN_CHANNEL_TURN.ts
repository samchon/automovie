import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bones `trunkTurn` covers: the spine and the chest above the pelvis, not
 * the shoulder girdles.
 */
export const HUMAN_CHANNEL_TURN: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
];
