import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanInstance, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../planHumanAction";
import { prepareHumanPlan } from "../prepareHumanPlan";

import { plan as instancePlan } from "./plan";
import { interrupts as instanceInterrupts } from "./interrupts";

/** Play the same rigid copy as an ordinary prepared chain member. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanInstance.IParams>,
): IAutoMovieMotionHumanPrepared {
  const motion = instancePlan(context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "copy", length: motion.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: instanceInterrupts,
    phases,
    base: prepareHumanPlan(planHumanAction(motion, context)),
    parts: [],
  });
}
