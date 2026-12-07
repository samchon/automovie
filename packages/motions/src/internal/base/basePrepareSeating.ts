import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import type { IPaced as IPreparePaceHumanMotionPaced } from "../action-placement/prepare-pace-human-motion/IPaced";
import { preparePaceHumanMotion } from "../action-placement/preparePaceHumanMotion";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepare as humanSeatingPrepare } from "../locomotion/human-seating/prepare";

/**
 * Prepare the seat transition and its contact clock for the entered body.
 */
export function basePrepareSeating(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSit.IParams,
  timing: (IAutoMovieMotionHumanBase.ISeatClock) | undefined,
): IAutoMovieMotionHumanBase.IPreparedSeating {
  function prepare(
    entered: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanActionPlan {
    return humanSeatingPrepare({ ...entered, params: props }, timing);
  }
  const { context: paced, motion: planned }: Pick<
    IPreparePaceHumanMotionPaced<IAutoMovieMotionHumanActionPlan>,
    "context" | "motion"
  > =
    timing === undefined && context.handover === undefined
      ? preparePaceHumanMotion(prepare)(context)
      : { context, motion: prepare(context) };
  const motion: IHumanPlan = planHumanAction(planned, paced);
  function eventTime(name: string): number {
    // Both seating routes declare these instants on the same body and clock.
    return (
      motion.events.find((event): boolean => event.name === name)!.time
    );
  }
  return {
    end: motion.end,
    times: {
      commit: eventTime("commit"),
      contact: eventTime("seatContact"),
      seated: eventTime("seated"),
      end: motion.end,
    },
    part: prepareHumanPlan(motion),
    read: motion.posture,
    ...(planned.contact === undefined ? {} : { decisive: planned.contact }),
  };
}
