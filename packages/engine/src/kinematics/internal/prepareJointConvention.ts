import type { IAutoMovieJointAxes, IAutoMovieRestFrame } from "@automovie/interface";

import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { normalizeJointAxesKinematics } from "./normalizeJointAxesKinematics";

/*
 * Admit one bone's axes and optional affine frames.
 */
export function prepareJointConvention(
  axes: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IPreparedJointConvention {
  return {
    axes,
    basis: normalizeJointAxesKinematics(axes, "jointToQuaternion axes"),
    frame,
  };
}
