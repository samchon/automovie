import type {
  IAutoMovieJointAxes,
  IAutoMovieJointLimitRotation,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareClinical } from "./prepareClinical";
import { prepareSwingTwist } from "./prepareSwingTwist";

/**
 * Prepare an articulation's projection onto its link's limit; the articulation
 * itself when it already lies inside.
 */
export function prepareProject(
  limit: IAutoMovieJointLimitRotation,
  axes: IAutoMovieJointAxes,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  if (limit.type === "free")
    return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => q;
  if (limit.type === "clinical") return prepareClinical(limit.constraint, axes);
  return prepareSwingTwist(
    axes.twist,
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180),
    limit.type === "cone" ? limit.twist : limit.limit.twist,
  );
}
