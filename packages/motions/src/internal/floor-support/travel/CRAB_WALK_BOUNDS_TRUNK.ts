import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * What the crab walk's body can hold: the pelvis heights its bent arms and legs
 * reach, and the trunk extension its spine and chest allow.
 */

/**
 * The trunk's bones that arch, from the pelvis up.
 */
export const CRAB_WALK_BOUNDS_TRUNK: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
];
