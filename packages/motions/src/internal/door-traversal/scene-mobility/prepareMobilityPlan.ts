import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanActionLaw, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";

/** Keep each mobility plan's clock, events and contacts in its prepared body. */
export function prepareMobilityPlan<P extends object>(
  context: IAutoMovieMotionHumanActionContext<P>,
  action: IAutoMovieMotionHumanActionLaw<P>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanActionPlan = action.plan(context);
  const motion = planHumanAction(plan, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
  });
  const yields = plan.yields ?? action.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: action.interrupts,
    ...(yields === undefined ? {} : { yields }),
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
}
