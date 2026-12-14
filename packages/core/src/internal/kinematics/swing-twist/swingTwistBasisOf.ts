import type {
  IAutoMovieJointAxes,
  IAutoMovieSwingTwistBasis,
} from "@automovie/interface";

import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import { swingTwistBasisFromNormalized } from "./swingTwistBasisFromNormalized";

export function swingTwistBasisOf(
  axes: IAutoMovieJointAxes,
): IAutoMovieSwingTwistBasis.IBasis {
  return swingTwistBasisFromNormalized(
    normalizeClinicalJointAxes(axes, "swingTwistRange axes"),
  );
}
