import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareAdmitPreparedJointInto } from "../forward-kinematics/prepareAdmitPreparedJointInto";
import type { IJointComposer } from "./IJointComposer";

/**
 * Prepare a composer for changing clinical coordinates on the same admitted
 * basis and frame: the three axes' directions and lengths are read once, and
 * each call converts the coordinates and composes them in the basis's order.
 * Every result is a fresh quaternion.
 */
export function prepareJointToQuaternionOnBasis(
  basis: IAutoMovieJointAxes,
  frame?: IAutoMovieRestFrame,
): IJointComposer {
  const admitInto: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void = prepareAdmitPreparedJointInto({ axes: basis, basis, frame });
  const scratch: Float64Array = new Float64Array(4);
  return (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ): IAutoMovieQuaternion => {
    admitInto(scratch, 0, joint.flexion, joint.abduction, joint.twist);
    return {
      x: scratch[0]!,
      y: scratch[1]!,
      z: scratch[2]!,
      w: scratch[3]!,
    };
  };
}
