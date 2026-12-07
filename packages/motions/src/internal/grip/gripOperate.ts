import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { plan as operatePlan } from "../arm-targeting/operate/plan";

/**
 * Prepares a complete reach, operation and release with one operating hand.
 */
export function gripOperate(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanOperate.IParams,
): IAutoMovieMotionHumanGrip.IOperation {
  const action: IAutoMovieMotionHumanActionPlan = operatePlan({
    ...context,
    params: props,
  });
  const motion = planHumanAction(action, context);
  const channels: IAutoMovieMotionHumanActionPlan["channels"] =
    action.channels;
  return {
    ...prepareHumanPlan(
      motion,
      context.carrier === undefined || channels === undefined
        ? undefined
        : {
            name: "operate",
            channels: HUMAN_CHANNEL_ORDER.filter(
              (channel) => channels.includes(channel),
            ),
            start: 0,
            end: motion.end,
          },
    ),
    end: motion.end,
    ...(action.contact === undefined ? {} : { decisive: action.contact }),
  };
}
