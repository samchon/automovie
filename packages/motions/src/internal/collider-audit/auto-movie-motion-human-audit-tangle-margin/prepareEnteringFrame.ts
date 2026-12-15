import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import type { EnteringFrame } from "./EnteringFrame";
import { prepareEnteringParts } from "./prepareEnteringParts";

/** Bind the entire ordered collider profile for a cross-body audit. */
export function prepareEnteringFrame(
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
): EnteringFrame {
  return prepareEnteringParts(model.parts);
}
