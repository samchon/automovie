import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";

/** Keep each mobility plan's clock, events and contacts in its prepared body. */
export function prepareMobilityPlan<P extends object>(
  context: IAutoMovieMotionHumanActionContext<P>,
  action: Pick<IAutoMovieMotionHumanActionLaw<P>, "interrupts" | "yields">,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanPrepared {
  const motion: ReturnType<typeof planHumanAction> = planHumanAction(
    plan,
    context,
  );
  const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "travel", length: motion.end, fixed: true, event: false },
      ],
    });
  const yields: IAutoMovieMotionHumanActionLaw<P>["yields"] = plan.yields ?? action.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: action.interrupts,
    ...(yields === undefined ? {} : { yields }),
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
}
