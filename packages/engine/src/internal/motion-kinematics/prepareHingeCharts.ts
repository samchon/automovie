import type { IAutoMovieJointPose, IAutoMovieJointAxes, IAutoMovieRestFrame, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { IHingeCharts } from "./IHingeCharts";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";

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
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(basis);

  // Right-handedness of the basis, as the decomposition reads it.
  const handed: 1 | -1 =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const placement: IAutoMovieJointAxes["twistPlacement"] =
    basis.rotationOrder === "flexion-abduction-twist"
      ? undefined
      : basis.twistPlacement;
  const flexion: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.flexion);
  const abduction: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.abduction);
  const twist: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.twist);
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
  ): AutoMovieEngineMotionKinematics.IHingedChainJointCharts => {
    const rig: IAutoMovieResolvedJointAngles = decompose(q);
    const other: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematics.alternateRigJointAngles(rig, placement, handed);
    return [lifted(rig), lifted(other)];
  };
}
