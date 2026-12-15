import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieCoreKinematicsJointRotation } from "../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { prepareToClinicalAngle } from "../joint-rom/prepareToClinicalAngle";
import { alternateRigJointAngles } from "../pose-resolution/alternateRigJointAngles";
import type { IHingeCharts } from "./IHingeCharts";

/**
 * Prepare a joint rotation's two Euler readings, clinical degrees: the principal
 * chart and the other triple that composes to the same rotation
 * (`alternateRigJointAngles`), each lifted through the joint's rest frame as
 * the decomposition lifts its own (`prepareToClinicalAngle`). These are the two
 * families of solutions Tolani, Goswami and Badler 2000 (section 3.3) find for
 * the root's and the end joint's angles.
 */
export function prepareHingeCharts(
  bone: IAutoMovieJointPose["bone"],
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IHingeCharts {
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(basis);

  // Right-handedness of the basis, as the decomposition reads it.
  const handed: 1 | -1 =
    AutoMovieCoreVector3.dot(
      basis.twist,
      AutoMovieCoreVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const placement: IAutoMovieJointAxes["twistPlacement"] =
    basis.rotationOrder === "flexion-abduction-twist"
      ? undefined
      : basis.twistPlacement;
  const flexion: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.flexion);
  const abduction: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.abduction);
  const twist: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.twist);
  function lifted(angles: IAutoMovieResolvedJointAngles): IAutoMovieJointPose {
    return {
      bone,
      flexion: flexion(angles.flexion),
      abduction: abduction(angles.abduction),
      twist: twist(angles.twist),
    };
  }
  return (
    q: IAutoMovieQuaternion,
  ): AutoMovieCoreMotionKinematics.IHingedChainJointCharts => {
    const rig: IAutoMovieResolvedJointAngles = decompose(q);
    const other: IAutoMovieResolvedJointAngles =
      alternateRigJointAngles(rig, placement, handed);
    return [lifted(rig), lifted(other)];
  };
}
