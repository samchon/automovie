import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/**
 * Lower a put-down plan to the placement's phases and base, the working arm
 * and hand riding a carrier the performer rides.
 */
export function custodyPutDownPlan(
  context: IAutoMovieMotionHumanActionContext,
  action: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const motion = planHumanAction(action, context);
  return {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "placement", length: motion.end, fixed: true, event: false },
      ],
    }),
    base: prepareHumanPlan(
      motion,
      context.carrier === undefined
        ? undefined
        : {
            name: "placement",
            channels: [`${side}Arm`, `${side}Hand`],
            start: 0,
            end: motion.end,
          },
    ),
    parts: [],
    decisive: "placed",
  };
}
