import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../IHumanPlan";
import { planHumanAction } from "../planHumanAction";
import { prepareHumanPlan } from "../prepareHumanPlan";

/** Prepare a winter travel plan as a one-phase action, with an optional event. */
export function prepareWinterPlan(
  context: IAutoMovieMotionHumanActionContext,
  law: Pick<IAutoMovieMotionHumanActionLaw, "interrupts" | "yields">,
  plan: IAutoMovieMotionHumanActionPlan,
  event?: { name: string; time: number },
): IAutoMovieMotionHumanPrepared {
  const motion: IHumanPlan = planHumanAction(plan, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
  });
  const yields = plan.yields ?? law.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(
      event === undefined
        ? motion
        : {
            ...motion,
            events: [...motion.events, { name: event.name, time: event.time }],
          },
    ),
    parts: [],
    interrupts: law.interrupts,
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
    ...(yields === undefined ? {} : { yields }),
  });
}
