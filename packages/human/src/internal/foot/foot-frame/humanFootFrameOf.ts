import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * A foot's frame. The feet stand parallel, as in the Neutral-0 position (DGUV
 * Form F 4030).
 *
 * @param d Dimensions in calibration millimetres, all positive.
 */
export function humanFootFrameOf({
  length,
  breadth,
  ankle,
  ball,
}: IHumanFootFrame.IDimensions): IHumanFootFrame.IFrame {
  if (length <= 0 || breadth <= 0 || ankle <= 0 || ball <= 0)
    throw new Error("A foot needs positive dimensions");
  const [heel, inside]: readonly [number, number] = HUMAN_FOOT_PRIOR_PRIOR.ankle;
  return {
    L: length,
    B: breadth,
    H: ankle,
    first: ball / length,
    at: (a: number, u: number, y: number): AutoMovieVector3Tuple =>
      [(a - heel) * length, y, (u - inside) * breadth],
  };
}
