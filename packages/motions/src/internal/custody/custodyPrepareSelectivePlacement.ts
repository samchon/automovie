import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planSelectiveSetDown } from "../prehension/planSelectiveSetDown";

/**
 * Prepare a selected item's placement while the same hand retains a second item.
 */
export function custodyPrepareSelectivePlacement(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ISelectivePlacement,
): IAutoMovieResult<Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "phases" | "base">, IAutoMovieMotionError, null> {
  const planned: ReturnType<typeof planSelectiveSetDown> = planSelectiveSetDown(context, props);
  if (!planned.success) return planned;
  const motion: ReturnType<typeof planHumanAction> = planHumanAction(
    planned.value,
    context,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "setDown", length: motion.end, fixed: true, event: false },
      ],
    });
  const value: Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "phases" | "base"> = {
    phases: { ...phases, events: (): IAutoMovieMotionEvent[] => [] },
    base: prepareHumanPlan(motion),
  };
  return { ...planned, value };
}
