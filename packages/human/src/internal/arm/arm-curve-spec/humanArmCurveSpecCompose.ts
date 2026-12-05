import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

import { humanArmCurveSpecApply } from "./humanArmCurveSpecApply";
import { humanArmCurveSpecRotate } from "./humanArmCurveSpecRotate";

/** Compose `parent ∘ child`: the child frame in the parent's parent. */
export function humanArmCurveSpecCompose(
  parent: IAutoMovieHumanArmCurveSpec.ITransform,
  child: IAutoMovieHumanArmCurveSpec.ITransform,
): IAutoMovieHumanArmCurveSpec.ITransform {
  return {
    origin: humanArmCurveSpecApply(parent, child.origin),
    axes: [
      humanArmCurveSpecRotate(parent, child.axes[0]),
      humanArmCurveSpecRotate(parent, child.axes[1]),
      humanArmCurveSpecRotate(parent, child.axes[2]),
    ],
  };
}
