import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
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
  return {
    duration: action.duration,
    events: action.events,
    contacts: action.contacts,
    posture: prepareRead(action),
    ...(action.legsStill === undefined ? {} : { legsStill: action.legsStill }),
    ...(action.follows === undefined ? {} : { follows: action.follows }),
    ...(action.still === undefined ? {} : { still: action.still }),
    ...preparePlaced(action),
    ...prepareStop(action),
    ...prepareVerify(action),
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

/*
 * The action's posture by the second.
 */
function prepareRead(
  action: IAutoMovieMotionHumanActionPlan,
): (t: number) => IAutoMovieMotionHumanPosture {
  return (t: number): IAutoMovieMotionHumanPosture => action.posture(t);
}

/*
 * What the action writes over the pose displayed.
 */
function preparePlaced({
  playback,
}: IAutoMovieMotionHumanActionPlan): Pick<IHumanPlan, "placed"> {
  return playback === undefined
    ? {}
    : {
        placed: (t: number, pose: IAutoMoviePose): IAutoMoviePose | undefined =>
          playback.placed?.(t, pose),
      };
}

/*
 * The action's reader under its stops.
 */
function prepareStop(
  action: IAutoMovieMotionHumanActionPlan,
): Pick<IHumanPlan, "stop"> {
  return action.stop === undefined
    ? {}
    : {
        stop: (
          contacts: readonly IAutoMovieMotionWeaponContact[],
        ): IAutoMovieMotionHumanPreparedPosture["read"] => {
          action.stop!(contacts);
          action.prepare?.();
          return prepareRead(action);
        },
      };
}

/*
 * The action's check of its contacts on what is displayed.
 */
function prepareVerify(
  action: IAutoMovieMotionHumanActionPlan,
): Pick<IHumanPlan, "verifyDisplayed"> {
  return action.verifyDisplayed === undefined
    ? {}
    : {
        verifyDisplayed: (bones, interval): void =>
          action.verifyDisplayed!(bones, interval),
      };
}
