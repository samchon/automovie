import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../internal/HUMAN_CHANNEL_ORDER";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import type { IHumanPlanOver } from "../../internal/action-preparation/IHumanPlanOver";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";

/*
 * A planner's motion as a part: a posture track and its goals' track, its
 * events and contact windows, and what it takes, reads and ends on. The seeds
 * its limbs are closed from are the placed act's, which the performance solves
 * once (`prepareHumanLimbSeeds`).
 * Parameter plan: The planner's motion.
 * Parameter over: What of it lies over a base, and when; the whole plan is the
 * base when absent.
 * Returns: The part.
 */
export function prepareHumanPlan(
  plan: IHumanPlan,
  over?: IHumanPlanOver,
): IAutoMovieMotionHumanPreparedPart {
  const channels: readonly AutoMovieMotionHumanChannel[] =
    over?.channels ?? HUMAN_CHANNEL_ORDER;
  const name: string = over?.name ?? "base";
  const start: number = over?.start ?? 0;
  const motionEnd: number = plan.end;
  const end: number = over?.end ?? motionEnd;
  const left: boolean = moves(plan, "left", "leftHand");
  const right: boolean = moves(plan, "right", "rightHand");
  const preparePosture: IHumanPlan["preparePosture"] = plan.preparePosture;
  const enteredChannels: IHumanPlan["enteredChannels"] =
    plan.enteredChannels?.filter((channel) => channels.includes(channel));
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name,
        slot: 0,
        over: over !== undefined,
        start,
        end,
        channels,
        driven: channels.filter(
          (channel: AutoMovieMotionHumanChannel): boolean =>
            ((channel !== "leftArm" && channel !== "leftHand") || left) &&
            ((channel !== "rightArm" && channel !== "rightHand") || right),
        ),
        ...(enteredChannels === undefined ? {} : { enteredChannels }),
        ...(plan.legsStill === undefined ? {} : { legsStill: plan.legsStill }),
        ...(plan.follows === undefined ? {} : { follows: plan.follows }),
        ...(plan.still === undefined ? {} : { still: plan.still }),
        ...(over !== undefined || plan.balanceWindow === undefined
          ? {}
          : { balanceWindow: plan.balanceWindow }),
        ...(over !== undefined || plan.physicalWindow === undefined
          ? {}
          : { physicalWindow: plan.physicalWindow }),
        ...(plan.placed === undefined ? {} : { placed: plan.placed }),
        ...(plan.preparePlaced === undefined
          ? {}
          : { preparePlaced: plan.preparePlaced }),
        ...(plan.stop === undefined ? {} : { stop: plan.stop }),
        ...(plan.verifyDisplayed === undefined
          ? {}
          : { verifyDisplayed: plan.verifyDisplayed }),
        read: clamped(plan.posture.bind(plan)),
        ...(preparePosture === undefined
          ? {}
          : {
              prepareRead: (
                channels: readonly AutoMovieMotionHumanChannel[],
              ): IAutoMovieMotionHumanPreparedPosture["read"] =>
                clamped(preparePosture.call(plan, channels)),
            }),
      },
      { type: "goals", of: name, slot: 0, start, end },
    ],
    events: plan.events,
    contacts: plan.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanPreparedContact => ({ ...window }),
    ),
    claims: plan.claims ?? [],
    mounts: plan.mounts ?? [],
    wears: plan.wears ?? [],
    holds: (plan.holds ?? []).map(
      ({
        capture,
        ...hold
      }: IAutoMovieMotionPropHold): IAutoMovieMotionHumanPreparedHold => ({
        ...hold,
        ...(capture === undefined ? {} : { caught: capture }),
      }),
    ),
    drives: plan.driven ?? [],
    ...(plan.wields === undefined ? {} : { wields: plan.wields }),
    defaults: plan.defaults ?? [],
    variations: plan.variations ?? [],
    ...(plan.base === undefined ? {} : { ends: plan.base }),
  });

  function clamped(
    read: IAutoMovieMotionHumanPreparedPosture["read"],
  ): IAutoMovieMotionHumanPreparedPosture["read"] {
    return (
      ...[t, projection, evaluation]: Parameters<typeof read>
    ): IAutoMovieMotionHumanPosture =>
      read(Math.min(motionEnd, Math.max(0, t)), projection, evaluation);
  }
}

/*
 * Whether a plan moves a hand, with a contact window or without one.
 */
function moves(
  plan: IHumanPlan,
  side: "left" | "right",
  part: IAutoMovieMotionHumanContactWindow["part"],
): boolean {
  return (
    (plan.hands ?? []).includes(side) ||
    plan.contacts.some(
      (window: IAutoMovieMotionHumanContactWindow): boolean =>
        window.part === part,
    )
  );
}
