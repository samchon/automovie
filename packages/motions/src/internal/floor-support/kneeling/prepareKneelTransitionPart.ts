import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
} from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { planKneel } from "./planKneel";

/** Fit the kneel on its own clock and leave its events on the prepared base. */
export function prepareKneelTransitionPart(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanKneel.IParams,
): IAutoMovieMotionHumanBase.IPreparedKneelTransition {
  const occurrence: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
    { ...context, params: props };
  const plan: IAutoMovieMotionHumanActionPlan = planKneel(occurrence);
  const motion: IHumanPlan = planHumanAction(plan, occurrence);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(occurrence, {
      phases: [
        { name: "kneel", length: motion.end, fixed: true, event: false },
      ],
    });
  return {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
    ...(plan.yields === undefined ? {} : { yields: plan.yields }),
  };
}
