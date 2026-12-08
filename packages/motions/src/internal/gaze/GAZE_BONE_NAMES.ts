import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { GazeBoneMode } from "./GazeBoneMode";

/**
 * Original eye-midpoint, cervical-rest and final-eye frame demands.
 */
export const GAZE_BONE_NAMES: Readonly<Record<GazeBoneMode, readonly AutoMovieHumanoidBone[]>> = {
  direction: ["hips", "leftEye", "rightEye"],
  head: ["hips", "head"],
  eyes: ["head", "leftEye", "rightEye"],
};
