import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { humanLimbFrameMirror } from "../../kinematics/limb-frame/humanLimbFrameMirror";

/** A side's frame from the left frame's. */
export function humanHandSideSidedFrame(
  f: IAutoMovieLoftSectionFrame,
  sign: 1 | -1,
): IAutoMovieLoftSectionFrame {
  return sign === 1 ? f : humanLimbFrameMirror(f);
}
