import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryPoseResolutionOperations } from "../../../operations/AutoMovieGeometryPoseResolutionOperations";
import type { IResolvePreparedChainLowerSource } from "./IResolvePreparedChainLowerSource";

const prepareJointToQuaternion = AutoMovieGeometryPoseResolutionOperations.prepareJointToQuaternion;

/**
 * The composer of one chain bone's records. Without a rig the bone's clinical
 * axes are admitted here, and axes that are refused refuse at a record, so a
 * bone without one is never refused.
 */
export function prepareComposer(
  source: Omit<IResolvePreparedChainLowerSource, "prepared">,
  bone: IAutoMovieJointPose["bone"],
): AutoMovieGeometryKinematicsJointRotation.IComposer {
  if (source.rig !== undefined)
    return source.rig.composer(bone, source.restFrames?.[bone]);
  try {
    return prepareJointToQuaternion(
      source.jointAxes?.[bone],
      source.restFrames?.[bone],
    );
  } catch (refusal) {
    return (): never => {
      throw refusal;
    };
  }
}
