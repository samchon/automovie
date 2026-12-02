import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

import type { IHumanPlan } from "./IHumanPlan";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * A planner's action as the motion a part carries. Placement reads the
 * provisional plan; final preparation runs once with its committed contacts.
 */
export function planHumanAction(
  action: IAutoMovieMotionHumanActionPlan,
  { settled, stops }: Pick<
    IAutoMovieMotionHumanActionContext,
    "settled" | "stops"
  >,
): IHumanPlan {
  if (settled === true && stops !== undefined && stops.length !== 0)
    action.stop?.(stops);
  const plan: IAutoMovieMotionHumanActionPlan =
    settled === true ? (action.prepare?.() ?? action) : action;
  const { playback }: IAutoMovieMotionHumanActionPlan = plan;
  const { read, prepareRead }: IAutoMovieMotionHumanPreparedPosture.IReads =
    readPlan(plan);
  const preparePlaced: IAutoMovieMotionHumanPlayback["preparePlaced"] =
    playback?.source.preparePlaced;
  return {
    end: plan.end,
    events: plan.events,
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
    contacts: plan.contacts,
    posture: read,
    ...(prepareRead === undefined ? {} : { preparePosture: prepareRead }),
    ...(plan.enteredChannels === undefined
      ? {}
      : { enteredChannels: plan.enteredChannels }),
    ...(plan.legsStill === undefined ? {} : { legsStill: plan.legsStill }),
    ...(plan.follows === undefined ? {} : { follows: plan.follows }),
    ...(plan.still === undefined ? {} : { still: plan.still }),
    ...(plan.balanceWindow === undefined
      ? {}
      : { balanceWindow: plan.balanceWindow }),
    ...(plan.physicalWindow === undefined
      ? {}
      : { physicalWindow: plan.physicalWindow }),
    ...(playback?.placed === undefined ? {} : { placed: playback.placed }),
    ...(preparePlaced === undefined ? {} : { preparePlaced }),
    ...(settled === true || action.stop === undefined
      ? {}
      : {
          stop: (
            contacts: readonly IAutoMovieMotionWeaponContact[],
          ): IAutoMovieMotionHumanPreparedPosture.IReads => {
            action.stop!(contacts);
            return readPlan(action);
          },
        }),
    ...(plan.verifyDisplayed === undefined
      ? {}
      : { verifyDisplayed: plan.verifyDisplayed }),
    ...(plan.hands === undefined ? {} : { hands: plan.hands }),
    ...(plan.base === undefined ? {} : { base: plan.base }),
    ...(plan.holds === undefined ? {} : { holds: plan.holds }),
    ...(plan.claims === undefined ? {} : { claims: plan.claims }),
    ...(plan.mounts === undefined ? {} : { mounts: plan.mounts }),
    ...(plan.wears === undefined ? {} : { wears: plan.wears }),
    ...(plan.defaults === undefined ? {} : { defaults: plan.defaults }),
    ...(plan.variations === undefined ? {} : { variations: plan.variations }),
    ...(plan.wields === undefined ? {} : { wields: plan.wields }),
    driven: (plan.drives ?? []).map(
      (
        drive: IAutoMovieMotionPropDrive,
      ): IAutoMovieMotionHumanPreparedDrive => {
        const start: number = drive.start * plan.end;
        const end: number = drive.end * plan.end;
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

/* The full and channel-specific readers of the same prepared result. */
function readPlan(
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanPreparedPosture.IReads {
  const { preparePosture }: IAutoMovieMotionHumanActionPlan = plan;
  return {
    read: plan.posture.bind(plan),
    ...(preparePosture === undefined
      ? {}
      : {
          prepareRead: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read =>
            preparePosture.call(plan, channels),
        }),
  };
}
