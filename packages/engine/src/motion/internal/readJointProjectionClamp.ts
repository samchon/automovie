import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/*
 * Admit one joint through a projector query's clamp. A native clamp is called
 * directly: it is a producer-owned arrow with lexical this, and it never
 * retains or mutates its input. A foreign, wrapped or replaced clamp keeps the
 * props receiver, and its output is copied by its bone and three clinical
 * coordinates before another call can overwrite a shared record.
 */
export function readJointProjectionClamp(
  state: Pick<
    IJointProjectionClamp,
    "props" | "initial" | "nativeInitial" | "args"
  >,
  clamp: IJointClamp,
  joint: IAutoMovieJointPose,
): IAutoMovieJointPose {
  const native: boolean =
    clamp === state.initial
      ? state.nativeInitial
      : AutoMovieEngineKinematics.borrowClampJoint(clamp) !== undefined;
  if (native) return clamp(joint);
  state.args[0] = joint;
  const shown: IAutoMovieJointPose = Reflect.apply(
    clamp,
    state.props,
    state.args,
  );
  return {
    bone: shown.bone,
    flexion: shown.flexion,
    abduction: shown.abduction,
    twist: shown.twist,
  };
}
