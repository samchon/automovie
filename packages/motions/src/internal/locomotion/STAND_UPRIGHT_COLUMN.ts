import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The plumb-line cost needs the shoulders and the head together.
 */
export const STAND_UPRIGHT_COLUMN: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "rightUpperArm",
  "head",
];
