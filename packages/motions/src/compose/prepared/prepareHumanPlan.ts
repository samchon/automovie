import type {
  AutoMovieHumanSide,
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
 * once (`prepareHumanFits`).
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
  const from: number = over?.from ?? 0;
  const to: number = over?.to ?? plan.duration;
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name,
        slot: 0,
        over: over !== undefined,
        from,
        to,
        channels,
        driven: channels.filter(
          (channel: AutoMovieMotionHumanChannel): boolean =>
            SIDES.every(
              (side: AutoMovieHumanSide): boolean =>
                (channel !== `${side}Arm` && channel !== `${side}Hand`) ||
                (plan.hands ?? []).includes(side) ||
                plan.contacts.some(
                  (window: IAutoMovieMotionHumanContactWindow): boolean =>
                    window.part === `${side}Hand`,
                ),
            ),
        ),
        ...(plan.legsStill === undefined ? {} : { legsStill: plan.legsStill }),
        read: (seconds: number): IAutoMovieMotionHumanPosture =>
          plan.posture(Math.min(plan.duration, Math.max(0, seconds))),
      },
      { type: "goals", of: name, slot: 0, from, to },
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
        ...(capture === undefined ? {} : { caught: capture.launch }),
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
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
