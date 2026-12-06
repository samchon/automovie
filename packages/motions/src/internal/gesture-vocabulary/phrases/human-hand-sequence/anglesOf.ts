import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { Angles } from "./Angles";
import { jointVector } from "./jointVector";

/** Index a pose's joints by bone slot. */
export function anglesOf(joints: readonly IAutoMovieJointPose[]): Angles {
  const angles: Angles = [];
  for (const joint of joints)
    angles[AutoMovieEngineBoneIndex[joint.bone]] = jointVector(joint);
  return angles;
}
