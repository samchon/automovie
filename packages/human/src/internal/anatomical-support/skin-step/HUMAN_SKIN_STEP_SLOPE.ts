import { HUMAN_SKIN_STEP_GLIDE } from "./HUMAN_SKIN_STEP_GLIDE";

/**
 * Peak slope of the `slide` step per half width, `1 / (2 (1 - GLIDE))`
 * (derived from `glide`).
 */
export const HUMAN_SKIN_STEP_SLOPE: number = 1 /
  (2 *
  (1 -
  HUMAN_SKIN_STEP_GLIDE));
