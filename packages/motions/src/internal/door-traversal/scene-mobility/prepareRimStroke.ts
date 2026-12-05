import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHandrimStroke, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { HumanHandrimStroke } from "../../mobility-aids/handrim/HumanHandrimStroke";

import { prepareMobilityPlan } from "./prepareMobilityPlan";

/**
 * Prepares a handrim stroke through the shared mobility plan.
 */
export function prepareRimStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandrimStroke>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, HumanHandrimStroke);
}
