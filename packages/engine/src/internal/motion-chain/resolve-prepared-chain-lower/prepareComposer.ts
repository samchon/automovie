import type { IAutoMovieJointPose } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";

import type { IResolvePreparedChainLowerSource } from "./IResolvePreparedChainLowerSource";

/**
 * The composer of one chain bone's records. Without a rig the bone's clinical
 * axes are admitted here, and axes that are refused refuse at a record, so a
 * bone without one is never refused.
 */
export function prepareComposer(
  source: Omit<IResolvePreparedChainLowerSource, "prepared">,
  bone: IAutoMovieJointPose["bone"],
): AutoMovieEngineKinematicsJointRotation.IComposer {
  if (source.rig !== undefined)
    return source.rig.composer(bone, source.restFrames?.[bone]);
  try {
    return AutoMovieEngineKinematics.prepareJointToQuaternion(
      source.jointAxes?.[bone],
      source.restFrames?.[bone],
    );
  } catch (refusal) {
    return (): never => {
      throw refusal;
    };
  }
}
