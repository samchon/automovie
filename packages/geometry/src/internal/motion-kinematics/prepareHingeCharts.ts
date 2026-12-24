import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryPoseResolutionOperations } from "../../operations/AutoMovieGeometryPoseResolutionOperations";
import type { IHingeCharts } from "./IHingeCharts";

const prepareToClinicalAngle = AutoMovieGeometryJointRomOperations.prepareToClinicalAngle;
const alternateRigJointAngles = AutoMovieGeometryPoseResolutionOperations.alternateRigJointAngles;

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
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      basis,
    );

  // Right-handedness of the basis, as the decomposition reads it.
  const handed: 1 | -1 =
    AutoMovieGeometryVector3.dot(
      basis.twist,
      AutoMovieGeometryVector3.cross(basis.flexion, basis.abduction),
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
  ): AutoMovieGeometryMotionKinematics.IHingedChainJointCharts => {
    const rig: IAutoMovieResolvedJointAngles = decompose(q);
    const other: IAutoMovieResolvedJointAngles =
      alternateRigJointAngles(rig, placement, handed);
    return [lifted(rig), lifted(other)];
  };
}
