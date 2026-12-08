import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The trunk's bones, in axial order: the segments trunk filtering and the
 * arm's obstacle demand both read as the trunk.
 */
export const HUMAN_ARM_OBSTACLE_BONES_TRUNK: readonly AutoMovieHumanoidBone[] =
  ["hips", "spine", "chest", "upperChest", "neck", "head"];
