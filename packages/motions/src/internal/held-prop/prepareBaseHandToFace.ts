import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHandToFace,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { handToFace } from "./handToFace";

/** Plan the hand-to-face task once and lay its span on the action's clock. */
export function prepareBaseHandToFace(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHandToFace.IParams,
): IAutoMovieMotionHumanBase.IPreparedHandToFace {
  const motion: IHumanPlan = planHumanAction(
    handToFace.plan({ ...context, params: props }),
    context,
  );
  return {
    phases: AutoMovieMotionHumanPhases.sequence<"task">(context, {
      phases: [
        {
          name: "task",
          length: { type: "at", time: motion.end },
          event: false,
        },
      ],
    }),
    base: prepareHumanPlan(motion),
  };
}
