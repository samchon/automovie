import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/**
 * Admit a joint through a projector query's clamp. The exact native arrow
 * can read the joint directly because it never retains or mutates its input.
 * A foreign clamp keeps the props receiver. Copy its four output fields
 * before another call can overwrite a shared record.
 */
export function prepareReadJointProjectionClamp({
  props,
  initial,
  nativeInitial,
}: Pick<IJointProjectionClamp, "props" | "initial" | "nativeInitial">): (
  clamp: IJointClamp,
  joint: IAutoMovieJointPose,
) => IAutoMovieJointPose {
  return (
    clamp: IJointClamp,
    joint: IAutoMovieJointPose,
  ): IAutoMovieJointPose => {
    const native: boolean =
      clamp === initial
        ? nativeInitial
        : AutoMovieEngineKinematics.borrowClampJoint(clamp) !== undefined;
    if (native) return clamp(joint);
    const shown: IAutoMovieJointPose = Reflect.apply(clamp, props, [joint]);
    return {
      bone: shown.bone,
      flexion: shown.flexion,
      abduction: shown.abduction,
      twist: shown.twist,
    };
  };
}
