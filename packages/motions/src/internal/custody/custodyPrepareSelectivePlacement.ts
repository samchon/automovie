import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCustody, IAutoMovieMotionHumanAuthoring, IAutoMovieMotionHumanPhases, IAutoMovieMotionEvent } from "@automovie/interface";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planSelectiveSetDown } from "../prehension/planSelectiveSetDown";

/**
 * Prepare a selected item's placement while the same hand retains a second item.
 */
export function custodyPrepareSelectivePlacement(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ISelectivePlacement,
): Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "phases" | "base"> {
  const motion: ReturnType<typeof planHumanAction> = planHumanAction(
    planSelectiveSetDown(context, props),
    context,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "setDown", length: motion.end, fixed: true, event: false },
      ],
    });
  return {
    phases: { ...phases, events: (): IAutoMovieMotionEvent[] => [] },
    base: prepareHumanPlan(motion),
  };
}
