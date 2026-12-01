import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/*
 * A reader that admits one joint through a projector query's clamp. A native clamp is called
 * directly: it is a producer-owned arrow with lexical this, and it never
 * retains or mutates its input. A foreign, wrapped or replaced clamp keeps the
 * props receiver, and its output is copied by its bone and three clinical
 * coordinates before another call can overwrite a shared record.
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
