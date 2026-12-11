import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
} from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { planKneel } from "./planKneel";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";

/** Fit the kneel on its own clock and leave its events on the prepared base. */
export function prepareKneelTransitionPart(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanKneel.IParams,
): IAutoMovieResult<
  IAutoMovieMotionHumanBase.IPreparedKneelTransition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBase.IPreparedKneelTransition | null
> {
  const occurrence: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
    { ...context, params: props };
  const result = planKneel(occurrence);
  if (result.value === null) return noHumanMotionValue(result);
  const plan = result.value;
  const motion: IHumanPlan = planHumanAction(plan, occurrence);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(occurrence, {
      phases: [
        { name: "kneel", length: motion.end, fixed: true, event: false },
      ],
    });
  return { ...result, value: {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
    ...(plan.yields === undefined ? {} : { yields: plan.yields }),
  } };
}
