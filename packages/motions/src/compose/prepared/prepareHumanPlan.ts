import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../internal/HUMAN_CHANNEL_ORDER";
import type { IHumanPlan } from "./IHumanPlan";
import { prepareHumanPart } from "./prepareHumanPart";
import { prepareHumanPlanReader } from "./prepareHumanPlanReader";

/*
 * A planner's motion as a part: one posture track over the whole plan, its
 * events and contact windows, and what it takes, reads and ends on. The seeds
 * its limbs are closed from are solved here once (`prepareHumanPlanReader`), so
 * the track's reader only evaluates them and the plan's own function of time.
 * Parameter context: The occurrence's context.
 * Parameter plan: The planner's motion.
 * Parameter channels: The channels it writes; every one when absent.
 * Returns: The part.
 */
export function prepareHumanPlan(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanPlan,
  channels: readonly AutoMovieMotionHumanChannel[] = HUMAN_CHANNEL_ORDER,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        from: 0,
        to: plan.duration,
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
        read: prepareHumanPlanReader(context, plan),
      },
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
    defaults: plan.defaults ?? [],
    variations: plan.variations ?? [],
    ...(plan.base === undefined ? {} : { ends: plan.base }),
  });
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
