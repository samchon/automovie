import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionPropDrive,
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
  return {
    duration: action.duration,
    events: action.events,
    contacts: action.contacts,
    posture: (seconds: number): IAutoMovieMotionHumanPosture =>
      action.posture(seconds),
    ...(action.legsStill === undefined ? {} : { legsStill: action.legsStill }),
    ...(action.hands === undefined ? {} : { hands: action.hands }),
    ...(action.base === undefined ? {} : { base: action.base }),
    ...(action.holds === undefined ? {} : { holds: action.holds }),
    ...(action.wields === undefined ? {} : { wields: action.wields }),
    driven: (action.drives ?? []).map(
      (
        drive: IAutoMovieMotionPropDrive,
      ): IAutoMovieMotionHumanPreparedDrive => {
        const from: number = drive.from * action.duration;
        const to: number = drive.to * action.duration;
        return {
          prop: drive.prop,
          articulation: drive.articulation,
          travel: prepareHumanCurve({
            type: "scalar",
            keys: [
              { type: "stop", time: from, value: drive.travel(from) },
              { type: "stop", time: to, value: drive.travel(to) },
            ],
          }),
        };
      },
    ),
  };
}
