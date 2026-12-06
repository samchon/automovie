import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../../foot-support/HUMAN_FOOT_BEARING";

/**
 * Whether a material bears.
 */
export function near(
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
): bearing is IAutoMovieMotionHumanContactWindow.IMaterial {
  return (
    bearing !== undefined && Math.abs(bearing.clearance) <= HUMAN_FOOT_BEARING
  );
}
