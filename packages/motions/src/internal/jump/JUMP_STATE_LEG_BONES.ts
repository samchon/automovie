import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Only achieved ankles and knees are consumed after full canonical endpoint
 * resolution.
 */
export const JUMP_STATE_LEG_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftFoot",
  "rightFoot",
  "leftLowerLeg",
  "rightLowerLeg",
];
