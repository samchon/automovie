import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "./prepare-clinical-axis/IClinicalAxis";
import { prepareClinicalAxisAngles } from "./prepareClinicalAxisAngles";

/**
 * One clinical axis of a joint on the joint's rest frame.
 */
export function prepareClinicalAxis(
  frame: IAutoMovieRestFrame | undefined,
  axis: AutoMovieClinicalAxis,
): IPrepareClinicalAxisClinicalAxis {
  if (axis === "flexion")
    return {
      ...prepareClinicalAxisAngles(frame?.flexion),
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
      ...prepareClinicalAxisAngles(frame?.abduction),
      read: (joint: IAutoMovieJointPose): number | null => joint.abduction,
      moved: (
        joint: IAutoMovieJointPose,
        value: number,
      ): IAutoMovieJointPose => ({ ...joint, abduction: value }),
      direction: (basis: IAutoMovieJointAxes): IAutoMovieVector3 =>
        basis.abduction,
    };
  return {
    ...prepareClinicalAxisAngles(frame?.twist),
    read: (joint: IAutoMovieJointPose): number | null => joint.twist,
    moved: (
      joint: IAutoMovieJointPose,
      value: number,
    ): IAutoMovieJointPose => ({ ...joint, twist: value }),
    direction: (basis: IAutoMovieJointAxes): IAutoMovieVector3 => basis.twist,
  };
}
