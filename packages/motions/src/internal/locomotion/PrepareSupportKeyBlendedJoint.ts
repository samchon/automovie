import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { PrepareSupportKeyBlendedJointAngles as JointAngles } from "./PrepareSupportKeyBlendedJointAngles";

/**
 * A posture's joint and its angles.
 */
export type PrepareSupportKeyBlendedJoint = [AutoMovieHumanoidBone, JointAngles | undefined];
