import type {
  AutoMovieClinicalAxis,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

/*
 * One clinical axis of a joint on the joint's rest frame.
 */
export function prepareClinicalAxis(
  frame: IAutoMovieRestFrame | undefined,
  axis: AutoMovieClinicalAxis,
): prepareClinicalAxis.IClinicalAxis {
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

export namespace prepareClinicalAxis {
  /*
   * One clinical axis of a joint on its rest frame.
   */
  export interface IClinicalAxis {
    /*
     * The joint's coordinate on it.
     */
    read: (joint: IAutoMovieJointPose) => number | null;

    /*
     * The joint with that coordinate replaced.
     */
    moved: (joint: IAutoMovieJointPose, value: number) => IAutoMovieJointPose;

    /*
     * The rig's axis.
     */
    direction: (basis: IAutoMovieJointAxes) => IAutoMovieVector3;

    /*
     * The clinical reading of a rig angle, degrees; an axis without a frame reads
     * the rig angle itself.
     */
    clinical: (angle: number) => number;

    /*
     * The rig angle of a clinical reading, degrees, null at rest.
     */
    rig: (clinical: number | null) => number | null;

    /*
     * The clinical reading of the rig angles 0 and 180.
     */
    zero: number;
    half: number;
  }
}

function prepareAngles(
  frame: IAutoMovieAxisFrame | undefined,
): Pick<prepareClinicalAxis.IClinicalAxis, "clinical" | "rig" | "zero" | "half"> {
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
