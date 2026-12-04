import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

import { apply } from "./apply";
import { rotate } from "./rotate";

export function compose(
  parent: IAutoMovieHumanArmCurveSpec.ITransform,
  child: IAutoMovieHumanArmCurveSpec.ITransform,
): IAutoMovieHumanArmCurveSpec.ITransform {
  return {
    origin: apply(parent, child.origin),
    axes: [
      rotate(parent, child.axes[0]),
      rotate(parent, child.axes[1]),
      rotate(parent, child.axes[2]),
    ],
  };
}
