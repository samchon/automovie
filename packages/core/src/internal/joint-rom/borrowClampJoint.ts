import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClamp } from "./IClamp";

export function borrowClampJoint(
  clamp: IClamp,
): ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) | undefined {
  return clamp.owned?.producer === clamp ? clamp : undefined;
}
