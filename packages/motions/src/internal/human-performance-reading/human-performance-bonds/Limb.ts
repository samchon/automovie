import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A limb channel of the posture.
 */
export type Limb = keyof IAutoMovieMotionHumanPosture["limbs"];
