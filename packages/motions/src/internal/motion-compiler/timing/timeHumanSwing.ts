import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBaseHangingSwingPlan } from "../../suspension-exercise/prepareBaseHangingSwingPlan";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time one period of a hanging swing, which passes its lowest point twice. */
export function timeHumanSwing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwing,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const plan: ReturnType<typeof prepareBaseHangingSwingPlan> =
    prepareBaseHangingSwingPlan(context, props, 0);
  if (!plan.success) return plan;
  const { period } = plan.value.measure;
  return {
    ...plan,
    value: {
      seconds: period,
      events: [
        { name: "bottom1", time: period / 4 },
        { name: "bottom2", time: (3 * period) / 4 },
      ],
      uses: [],
    },
  };
}
