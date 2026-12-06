import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../../foot-support/HUMAN_FOOT_BEARING";

/**
 * Whether a material bears.
 */
export function near(
  data: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
): data is IAutoMovieMotionHumanContactWindow.IMaterial {
  return data !== undefined && Math.abs(data.clearance) <= HUMAN_FOOT_BEARING;
}
