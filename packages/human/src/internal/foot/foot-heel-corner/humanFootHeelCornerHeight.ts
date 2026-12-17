import type { IAutoMovieHumanFootFrame } from "@automovie/interface";

import { HUMAN_FOOT_HEEL_CORNER_HEIGHT } from "./HUMAN_FOOT_HEEL_CORNER_HEIGHT";

/**
 * The corner's height over the floor, mm: the height the edges rise to at
 * the rearmost point, over which their tangent and curvature hand over from
 * the floor's to the neighbours'.
 *
 * @param frame The foot's frame.
 */
export function humanFootHeelCornerHeight(
  frame: IAutoMovieHumanFootFrame.IFrame,
): number {
  return HUMAN_FOOT_HEEL_CORNER_HEIGHT * frame.L;
}
