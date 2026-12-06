import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";

/**
 * Whether a material bears: one read within the foot's bearing clearance of
 * its surface, either side.
 */
export function isBearingMaterial(
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
): bearing is IAutoMovieMotionHumanContactWindow.IMaterial {
  return (
    bearing !== undefined && Math.abs(bearing.clearance) <= HUMAN_FOOT_BEARING
  );
}
