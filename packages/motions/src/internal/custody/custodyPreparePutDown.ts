import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPutDown, IAutoMovieMotionHumanAuthoring, IAutoMovieMotionHumanActionPlan, AutoMovieHumanSide } from "@automovie/interface";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/**
 * Prepare a held prop's placement and release at its requested destination.
 */
export function custodyPreparePutDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const action: IAutoMovieMotionHumanActionPlan = preparePutDownPlan(context);
  const motion = planHumanAction(action, context);
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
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
