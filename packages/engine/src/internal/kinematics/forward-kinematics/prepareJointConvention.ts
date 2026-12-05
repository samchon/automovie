import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/** Normalize the clinical axis basis once per convention. */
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
