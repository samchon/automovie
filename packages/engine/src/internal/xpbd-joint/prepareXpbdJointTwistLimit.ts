import type { IAutoMoviePhysicalJoint, IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/** Bind the joint's optional clinical swing-twist limit. */
export function prepareXpbdJointTwistLimit(
  swingTwist: IAutoMoviePhysicalJoint.ISwingTwist | undefined,
): ((relative: IAutoMovieQuaternion) => IAutoMovieQuaternion) | undefined {
  return swingTwist === undefined
    ? undefined
    : AutoMovieEnginePhysics.prepareLimitPhysicalSwingTwist(swingTwist);
}
