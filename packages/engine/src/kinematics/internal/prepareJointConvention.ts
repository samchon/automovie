import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/*
 * Admit one bone's axes and optional affine frames.
 */
export function prepareJointConvention(
  axes: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IPreparedJointConvention {
  return {
    axes,
    basis: AutoMovieEngineKinematics.normalizeJointAxes(
      axes,
      "jointToQuaternion axes",
    ),
    frame,
  };
}
