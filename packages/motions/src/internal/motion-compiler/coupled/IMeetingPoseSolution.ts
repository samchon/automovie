import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IMotionViolation } from "../terms/IMotionViolation";

/** A key pose fitted to its performers. */
export interface IMeetingPoseSolution {
  /** Each role's posture in the pose's frame. */
  readonly postures: readonly IAutoMovieMotionHumanPosture[];

  /** What the fit leaves unmet, named from the declaration. */
  readonly violations: readonly IMotionViolation[];
}
