import {
  AutoMovieHumanoidBone,
  type IAutoMovieJointRotationDomain,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedJointAngles,
  type IAutoMovieSolvePreparedChainPlantProps,
} from "@automovie/interface";

import { AutoMovieCoreKinematicsJointRotation } from "../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";

/**
 * Prepare one bone's clinical decomposition, read at its original post-geometry
 * site without a new closure per candidate.
 */
export function preparePlantAngles(
  props: Pick<
    IAutoMovieSolvePreparedChainPlantProps,
    "jointAxes" | "restFrames"
  >,
  rig: AutoMovieCoreMotionKinematics.IHingedChainFitRig | undefined,
  bone: AutoMovieHumanoidBone,
  domain: IAutoMovieJointRotationDomain,
): (rotation: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  return rig === undefined
    ? prepareDecomposeJointRotation(
        props.jointAxes?.[bone],
        props.restFrames?.[bone],
        domain,
      )
    : AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        rig.jointBasis(bone, "decomposeJointRotation axes"),
        props.restFrames?.[bone],
        domain,
      );
}
