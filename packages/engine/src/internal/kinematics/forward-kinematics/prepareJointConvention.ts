import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/** Normalize the clinical axis basis once per convention. */
export function prepareJointConvention(
  axes: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IPreparedJointConvention {
  return {
    axes,
    basis: normalizeClinicalJointAxes(
      axes,
      "jointToQuaternion axes",
    ),
    frame,
  };
}
