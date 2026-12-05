import { HUMAN_SKIN_STEP_GLIDE } from "./HUMAN_SKIN_STEP_GLIDE";

/**
 * Share of a ramp's half width over which the slope is level, `1 - 2 GLIDE`
 * (derived from `glide`).
 */
export const HUMAN_SKIN_STEP_LEVEL: number = 1 - 2 * HUMAN_SKIN_STEP_GLIDE;
