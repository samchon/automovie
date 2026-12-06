import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanRise, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../action-preparation/prepareHumanPlan";

import { plan as risePlan } from "./plan";
import { interrupts as riseInterrupts } from "./interrupts";
import { balance as riseBalance } from "./balance";

/** Prepare the rise with its planned clock, seat-off events and cuts. */
export function template(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>,
): IAutoMovieMotionHumanPrepared {
  const planned: IAutoMovieMotionHumanActionPlan = risePlan(context);
  const motion = planHumanAction(planned, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "rise", length: motion.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: riseInterrupts,
    balance: riseBalance,
    ...(planned.contact === undefined ? {} : { decisive: planned.contact }),
    ...(planned.yields === undefined ? {} : { yields: planned.yields }),
  });
}
