import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareLimitPhysicalSwingTwist } from "../physical-joint-targets/prepareLimitPhysicalSwingTwist";

/** Bind the joint's optional clinical swing-twist limit. */
export function prepareXpbdJointTwistLimit(
  swingTwist: IAutoMoviePhysicalJoint.ISwingTwist | undefined,
): ((relative: IAutoMovieQuaternion) => IAutoMovieQuaternion) | undefined {
  return swingTwist === undefined
    ? undefined
    : prepareLimitPhysicalSwingTwist(swingTwist);
}
