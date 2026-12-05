import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bones whose colliders give the body's side toward the bicycle at the
 * guiding station: the pelvis and the thighs, which pass the frame and the
 * saddle as the athlete walks.
 */
export const BIKE_GUIDE_FLANK_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "leftUpperLeg",
  "rightUpperLeg",
];
