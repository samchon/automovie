import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

import type { IHumanFitExteriorPair } from "../exterior/IHumanFitExteriorPair";

/**
 * Report a signed pair from the fit's already evaluated final pose.
 */
export function exteriorResidual(
  pair: IHumanFitExteriorPair,
): IAutoMovieMotionHumanBodyFitTypes.IExteriorResidual {
  return {
    separation: pair.contact.distance,
    bone: pair.bone,
    subject: pair.subject,
    part: pair.part,
  };
}
