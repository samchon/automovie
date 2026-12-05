import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFloorEntryStart } from "../IFloorEntryStart";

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

/*
 * The `keys` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `keys`.
 */
interface ILieDownKeysPrepared {
  /**
   * The `entered` `lieDown.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /**
   * The `stoodPose` `lieDown.plan` prepared.
   */
  stoodPose: IAutoMovieMotionHumanPosture;

  /**
   * The authored pose of each of the route's stages.
   */
  route: readonly IAutoMovieMotionHumanLieDown.IPose[];
}
