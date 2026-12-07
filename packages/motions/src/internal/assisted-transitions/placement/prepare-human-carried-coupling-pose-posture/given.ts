import type {
  IAutoMovieMotionHumanCarriedCouplingPose,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * The bearer of a role, refused when it is not given.
 */
export function given(
  found: IAutoMovieMotionHumanCarriedCouplingPose.IBearer | undefined,
  role: string,
): IAutoMovieMotionHumanCarriedCouplingPose.IBearer {
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: role,
      reason: `the carry's ${role} is not given`,
      fix: "name every bearer of the carry",
    });
  return found;
}
