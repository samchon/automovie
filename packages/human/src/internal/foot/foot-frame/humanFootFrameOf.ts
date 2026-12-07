import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * A foot's frame.
 *
 * @param d Dimensions in calibration millimetres, all positive.
 */
export function humanFootFrameOf(
  d: IAutoMovieHumanFootFrame.IDimensions,
): IAutoMovieHumanFootFrame.IFrame {
  if (d.length <= 0 || d.breadth <= 0 || d.ankle <= 0)
    throw new Error("A foot needs positive dimensions");
  const c: number = Math.cos(HUMAN_FOOT_PRIOR_PRIOR.yaw);
  const s: number = Math.sin(HUMAN_FOOT_PRIOR_PRIOR.yaw);

  // The plan point of the foot's own coordinates, turned out by the yaw
  // about the ankle's centre.
  function at(a: number, u: number, y: number): AutoMovieVector3Tuple {
    const along: number =
      (a - HUMAN_FOOT_PRIOR_PRIOR.ankle[0]) * d.length;
    const across: number =
      (u - HUMAN_FOOT_PRIOR_PRIOR.ankle[1]) * d.breadth;
    return [along * c - across * s, y, along * s + across * c];
  }

  return {
    L: d.length,
    B: d.breadth,
    H: d.ankle,
    ring: HUMAN_FOOT_PRIOR_PRIOR.ring * d.ankle,
    at,
    lateral: [-s, 0, c],
  };
}
