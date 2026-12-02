import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../internal/HUMAN_CHANNEL_ORDER";
import type { IHumanPlan } from "./IHumanPlan";
import type { IHumanPlanOver } from "./IHumanPlanOver";
import { prepareHumanPart } from "./prepareHumanPart";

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
  const end: number = over?.end ?? plan.duration;
  const left: boolean = moves(plan, "left", "leftHand");
  const right: boolean = moves(plan, "right", "rightHand");
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name,
        slot: 0,
        over: over !== undefined,
        start: start,
        end: end,
        channels,
        driven: channels.filter(
          (channel: AutoMovieMotionHumanChannel): boolean =>
            ((channel !== "leftArm" && channel !== "leftHand") || left) &&
            ((channel !== "rightArm" && channel !== "rightHand") || right),
        ),
        ...(plan.legsStill === undefined ? {} : { legsStill: plan.legsStill }),
        ...(plan.follows === undefined ? {} : { follows: plan.follows }),
        ...(plan.still === undefined ? {} : { still: plan.still }),
        ...(plan.placed === undefined ? {} : { placed: plan.placed }),
        ...(plan.stop === undefined ? {} : { stop: plan.stop }),
        ...(plan.verifyDisplayed === undefined
          ? {}
          : { verifyDisplayed: plan.verifyDisplayed }),
        read: (t: number): IAutoMovieMotionHumanPosture =>
          plan.posture(Math.min(plan.duration, Math.max(0, t))),
      },
      { type: "goals", of: name, slot: 0, start: start, end: end },
    ],
    events: plan.events,
    contacts: plan.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanPreparedContact => ({ ...window }),
    ),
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
