import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Neck/head + eyes + jaw (the look-at region).
 */
export const HEAD_BONES: readonly ["neck", "head", "leftEye", "rightEye", "jaw"] = [
  "neck",
  "head",
  "leftEye",
  "rightEye",
  "jaw",
] as const satisfies readonly AutoMovieHumanoidBone[];
