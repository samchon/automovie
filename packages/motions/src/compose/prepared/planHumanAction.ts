import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPlan } from "./IHumanPlan";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * A planner's action as the motion a part carries: its preparation run once, its
 * posture read by time, and each drive's minimum-jerk travel as one curve.
 */
export function planHumanAction(
  action: IAutoMovieMotionHumanActionPlan,
): IHumanPlan {
  action.prepare?.();
  const { playback }: IAutoMovieMotionHumanActionPlan = action;
  return {
    duration: action.duration,
    events: action.events,
    contacts: action.contacts,
    posture: action.posture,
    ...(action.legsStill === undefined ? {} : { legsStill: action.legsStill }),
    ...(action.follows === undefined ? {} : { follows: action.follows }),
    ...(action.still === undefined ? {} : { still: action.still }),
    // The writer is installed as the playback is prepared, and reads every bone.
    ...(playback === undefined
      ? {}
      : {
          placed: (
            t: number,
            pose: IAutoMoviePose,
          ): IAutoMoviePose | undefined => playback.placed?.(t, pose),
        }),
    ...(action.stop === undefined
      ? {}
      : {
          stop: (
            contacts: readonly IAutoMovieMotionWeaponContact[],
          ): IAutoMovieMotionHumanPreparedPosture["read"] => {
            action.stop!(contacts);
            action.prepare?.();
            return action.posture;
          },
        }),
    ...(action.verifyDisplayed === undefined
      ? {}
      : { verifyDisplayed: action.verifyDisplayed }),
    ...(action.hands === undefined ? {} : { hands: action.hands }),
    ...(action.base === undefined ? {} : { base: action.base }),
    ...(action.holds === undefined ? {} : { holds: action.holds }),
    ...(action.wields === undefined ? {} : { wields: action.wields }),
    driven: (action.drives ?? []).map(
      (
        drive: IAutoMovieMotionPropDrive,
      ): IAutoMovieMotionHumanPreparedDrive => {
        const start: number = drive.from * action.duration;
        const end: number = drive.to * action.duration;
        return {
          prop: drive.prop,
          articulation: drive.articulation,
          travel: prepareHumanCurve({
            type: "scalar",
            keys: [
              { type: "stop", time: start, value: drive.travel(start) },
              { type: "stop", time: end, value: drive.travel(end) },
            ],
          }),
        };
      },
    ),
  };
}
