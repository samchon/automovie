import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";

/**
 * Prepare a held prop's placement and release at its requested destination.
 */
export function custodyPreparePutDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const action: IAutoMovieMotionHumanActionPlan = preparePutDownPlan(context);
  const motion = planHumanAction(action, context);
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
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
