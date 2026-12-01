import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { LIE_DOWN_POSES_POSES } from "./lieDownPoses";
import type { IFloorEntryStart } from "./floorEntry";

/*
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
    ...route.map(
      ([key]) => LIE_DOWN_POSES_POSES[key as keyof typeof LIE_DOWN_POSES_POSES],
    ),
  ];
}

/*
 * The `keys` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `keys`.
 */
export interface ILieDownKeysPrepared {
  /*
   * The `entered` `lieDown.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /*
   * The `stoodPose` `lieDown.plan` prepared.
   */
  stoodPose: IAutoMovieMotionHumanPosture;

  /*
   * The `route` `lieDown.plan` prepared.
   */
  route: readonly [string, string][];
}
