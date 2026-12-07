import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import { humanArmCurveSpecApply } from "./humanArmCurveSpecApply";

/** Compose `parent ∘ child`: the child frame in the parent's parent. */
export function humanArmCurveSpecCompose(
  parent: IAutoMovieHumanArmCurveSpec.ITransform,
  child: IAutoMovieHumanArmCurveSpec.ITransform,
): IAutoMovieHumanArmCurveSpec.ITransform {
  return {
    origin: humanArmCurveSpecApply(parent, child.origin),
    axes: [
      humanSegmentFrameToWorldDirection(parent, child.axes[0]),
      humanSegmentFrameToWorldDirection(parent, child.axes[1]),
      humanSegmentFrameToWorldDirection(parent, child.axes[2]),
    ],
  };
}
