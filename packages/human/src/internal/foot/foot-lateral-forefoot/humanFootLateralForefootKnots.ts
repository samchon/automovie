import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootGuideFanned } from "../foot-guide/humanFootGuideFanned";
import { HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS } from "./HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS";

/**
 * The region's knots as world points, front to back, read in the fan's own
 * planes (AutoMovieHumanFootGuide.fanned).
 *
 * @param frame The foot's frame.
 * @param line The web line.
 */
export function humanFootLateralForefootKnots(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): AutoMovieVector3Tuple[] {
  return humanFootGuideFanned(frame, line, HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS);
}
