import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSolvePreparedChainPlantProps,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const prepareDecomposeJointRotation = SharedKinematics.prepareDecomposeJointRotation;

/**
 * Prepare one bone's clinical decomposition, read at its original post-geometry
 * site without a new closure per candidate.
 */
export function preparePlantAngles(
  props: Pick<
    IAutoMovieSolvePreparedChainPlantProps,
    "jointAxes" | "restFrames"
  >,
  rig: AutoMovieGeometryMotionKinematics.IHingedChainFitRig | undefined,
  bone: AutoMovieHumanoidBone,
  domain: IAutoMovieJointRotationDomain,
): (rotation: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  return rig === undefined
    ? prepareDecomposeJointRotation(
        props.jointAxes?.[bone],
        props.restFrames?.[bone],
        domain,
      )
    : AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
        rig.jointBasis(bone, "decomposeJointRotation axes"),
        props.restFrames?.[bone],
        domain,
      );
}
