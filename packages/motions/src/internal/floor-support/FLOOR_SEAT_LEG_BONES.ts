import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Joint-space origins needed by both folded-leg placements.
 */
export const FLOOR_SEAT_LEG_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
];
