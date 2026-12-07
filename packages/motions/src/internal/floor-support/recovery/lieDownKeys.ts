import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import type {
  ILieDownKeysPrepared,
} from "./lie-down-keys/ILieDownKeysPrepared";

/**
 * The route's keys: the entry's own tilt and joints (the frozen stand, or the
 * posture the entry displays), then each route key's authored pose.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `keys`.
 */
export function lieDownKeys(
  prepared: ILieDownKeysPrepared,
): IAutoMovieMotionHumanLieDown.IPose[] {
  const { entered, stoodPose, route }: ILieDownKeysPrepared = prepared;
  return [
    entered === null
      ? {
          pitch: stoodPose.pitch,
          roll: stoodPose.roll,
          joints: stoodPose.joints,
        }
      : { pitch: entered.pitch, roll: entered.roll, joints: entered.joints },
    ...route,
  ];
}
