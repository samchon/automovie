import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import { HumanSupportStep } from "../../carrier-support/HumanSupportStep";
import { humanSurfaceSupportStep } from "../../ground-contact/surface-motion/humanSurfaceSupportStep";
import { placeSupportStep } from "./placeSupportStep";

/** Keep a supported walking prefix without the completed transfer cut. */
export function supportStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISupportStepParams>,
): ReturnType<typeof placeSupportStep> {
  return placeSupportStep(context, HumanSupportStep(context), {
    interrupts: humanSurfaceSupportStep.interrupts,
    ...(humanSurfaceSupportStep.yields === undefined ? {} : { yields: humanSurfaceSupportStep.yields }),
  });
}
