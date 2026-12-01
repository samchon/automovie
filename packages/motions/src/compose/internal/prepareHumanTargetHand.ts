import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandTarget } from "../../posture/internal/HumanHandTarget";

/*
 * Prepare fixed hand-surface geometry while each queried posture/point
 * retains its actual default bend search or explicitly requested preset.
 */
export function prepareHumanTargetHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  normal: IAutoMovieVector3,
  options: IAutoMovieMotionHumanTarget.IHand = {},
): ReturnType<typeof prepareHumanHandTarget> {
  return prepareHumanHandTarget(body, side, normal, options);
}
