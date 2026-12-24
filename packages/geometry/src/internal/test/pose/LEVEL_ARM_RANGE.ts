import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { LEVEL_ARM_AXES } from "./LEVEL_ARM_AXES";
import { LEVEL_ARM_FRAME } from "./LEVEL_ARM_FRAME";

/** A ball whose swing has a border that is not the same on every side. */
export const LEVEL_ARM_RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -60, max: 180 },
  abduction: { min: -30, max: 180 },
  twist: { min: -90, max: 90 },
  swingDeg: 180,
  swingTwist: {
    twist: { min: -110, max: 135 },
    axes: LEVEL_ARM_AXES,
    frame: LEVEL_ARM_FRAME,
    border: [150, 120, 100, 120],
  },
};
