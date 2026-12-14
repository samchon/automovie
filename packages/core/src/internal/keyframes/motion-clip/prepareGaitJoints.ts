import type {
  IAutoMovieGaitLimb,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { IGaitJoint } from "./IGaitJoint";
import { prepareGaitLimbFlexion } from "./prepareGaitLimbFlexion";

/**
 * Prepare the joints a gait's rows drive by cycle seconds, one joint per bone
 * in the order its first row enters.
 */
export function prepareGaitJoints(
  limbs: readonly IAutoMovieGaitLimb[],
  period: number,
): (t: number) => IAutoMovieJointPose[] {
  // A limb's bone resolves to its joint where the limb enters.
  const joints: IGaitJoint[] = [];
  for (const limb of limbs) {
    let joint: IGaitJoint | undefined = joints.find(
      (candidate: IGaitJoint): boolean => candidate.bone === limb.bone,
    );
    if (joint === undefined) {
      joint = {
        bone: limb.bone,
        flexion: (): null => null,
        abduction: (): null => null,
        twist: (): null => null,
      };
      joints.push(joint);
    }
    const angle: (t: number) => number =
      prepareGaitLimbFlexion(limb, period);
    if (limb.axis === "abduction") joint.abduction = angle;
    else if (limb.axis === "twist") joint.twist = angle;
    else joint.flexion = angle;
  }
  return (t: number): IAutoMovieJointPose[] =>
    joints.map(
      (joint: IGaitJoint): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion(t),
        abduction: joint.abduction(t),
        twist: joint.twist(t),
      }),
    );
}
