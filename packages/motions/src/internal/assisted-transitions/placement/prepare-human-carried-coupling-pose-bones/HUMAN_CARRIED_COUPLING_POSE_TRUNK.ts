import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * The borne body of a coupled carry placed on its bearer: the carry's key
 * posture, the region places both bodies are read at, the anchor bone the borne
 * body rides, its posture carried by that bone at each instant and the bearer's
 * hold places. `HumanCarriedCoupling` states the coupling these read.
 */

/**
 * The bones `resolveHumanTrunk` places from a posture's root and joints
 * alone.
 */
export const HUMAN_CARRIED_COUPLING_POSE_TRUNK: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "rightShoulder",
];
