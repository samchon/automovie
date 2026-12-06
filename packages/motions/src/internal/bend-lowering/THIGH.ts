import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Both thighs, the bones whose roots are the hip joints.
 */
export const THIGH: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  leftUpperLeg: true,
  rightUpperLeg: true,
};
