import type {
  AutoMovieClinicalAxis,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "./prepare-clinical-axis/IClinicalAxis";

/**
 * One clinical axis of a joint on the joint's rest frame.
 */
export function prepareClinicalAxis(
  frame: IAutoMovieRestFrame | undefined,
  axis: AutoMovieClinicalAxis,
): IPrepareClinicalAxisClinicalAxis {
  if (axis === "flexion")
    return {
      ...prepareAngles(frame?.flexion),
      read: (joint: IAutoMovieJointPose): number | null => joint.flexion,
      moved: (
        joint: IAutoMovieJointPose,
        value: number,
      ): IAutoMovieJointPose => ({ ...joint, flexion: value }),
      direction: (basis: IAutoMovieJointAxes): IAutoMovieVector3 =>
        basis.flexion,
    };
  if (axis === "abduction")
    return {
      ...prepareAngles(frame?.abduction),
      read: (joint: IAutoMovieJointPose): number | null => joint.abduction,
      moved: (
        joint: IAutoMovieJointPose,
        value: number,
      ): IAutoMovieJointPose => ({ ...joint, abduction: value }),
      direction: (basis: IAutoMovieJointAxes): IAutoMovieVector3 =>
        basis.abduction,
    };
  return {
    ...prepareAngles(frame?.twist),
    read: (joint: IAutoMovieJointPose): number | null => joint.twist,
    moved: (
      joint: IAutoMovieJointPose,
      value: number,
    ): IAutoMovieJointPose => ({ ...joint, twist: value }),
    direction: (basis: IAutoMovieJointAxes): IAutoMovieVector3 => basis.twist,
  };
}

function prepareAngles(
  frame: IAutoMovieAxisFrame | undefined,
): Pick<IPrepareClinicalAxisClinicalAxis, "clinical" | "rig" | "zero" | "half"> {
  const convert: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame);
  const clinical = (angle: number): number => convert(angle)!;
  return {
    clinical,
    rig: AutoMovieEngineKinematics.prepareToRigAngle(frame),
    zero: clinical(0),
    half: clinical(180),
  };
}
