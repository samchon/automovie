import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IGestureStrokeBend } from "./IGestureStrokeBend";

/**
 * What carries a hand goal named in the heading frame: the posture it is read
 * on, and the spine's bend measured once per plan.
 */
export interface IGestureCarryInput {
  /** The posture's root, heading and tilt at the read. */
  base: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll" | "root">;

  /** The spine's bend, if any. */
  bend?: IGestureStrokeBend;
}
