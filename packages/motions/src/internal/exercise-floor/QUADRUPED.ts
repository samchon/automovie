import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { FLAT } from "./FLAT";

/** On hands and knees, the back level. */
export const QUADRUPED: IAutoMovieMotionHumanLieDown.IPose = {
  ...LIE_DOWN_POSES.quadruped,
  joints: { ...LIE_DOWN_POSES.quadruped.joints, ...FLAT },
};
