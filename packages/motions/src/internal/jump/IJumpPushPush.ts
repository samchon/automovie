import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IJumpPushArmsArm } from "./IJumpPushArmsArm";
import type { IJumpPushPhase } from "./IJumpPushPhase";

/**
 * The push-off's paths.
 */
export interface IJumpPushPush {
  /**
   * Read one unlowered phase sample at the push's own time.
   */
  sample: (t: number) => IJumpPushPhase;

  /**
   * The left arm's readers.
   */
  left: IJumpPushArmsArm;

  /**
   * The right arm's readers.
   */
  right: IJumpPushArmsArm;

  /**
   * The pelvis, both legs and toes at a push sample.
   */
  write: (
    phase: IJumpPushPhase,
  ) => Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs">;
}
