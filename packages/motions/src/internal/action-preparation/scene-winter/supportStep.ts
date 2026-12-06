import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSurface, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { humanSurfaceSupportStep } from "../../ground-contact/surface-motion/humanSurfaceSupportStep";

import { prepareWinterPlan } from "./prepareWinterPlan";

export function supportStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISupportStepParams>,
): IAutoMovieMotionHumanPrepared {
  const step = humanSurfaceSupportStep;
  return prepareWinterPlan(context, step, step.plan(context));
}
