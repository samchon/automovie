import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { LIE_DOWN_POSES } from "../LIE_DOWN_POSES";

/**
 * The prone key with both elbows near right angles as the palms take the
 * press.
 */
export const PUSH: IAutoMovieMotionHumanLieDown.IPose = {
  ...LIE_DOWN_POSES.prone,
  joints: {
    ...LIE_DOWN_POSES.prone.joints,
    leftLowerArm: [90, 0, 0],
    rightLowerArm: [90, 0, 0],
  },
};
