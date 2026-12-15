import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import { AutoMovieCoreMotionAirborneRotation } from "../../motion/trajectory/AutoMovieCoreMotionAirborneRotation";
import { prepareAirborneShapeHistory } from "../airborne-motion/airborne-shape-history/prepareAirborneShapeHistory";

/**
 * Build a history from actual simultaneous bone rates where the explicit
 * producer supplies them; unsupported instants retain the original millisecond
 * stencil. The producer takes the shape evaluation at the requested instant
 * and derives rates for those root-frame bones under unchanged model and
 * curve prerequisites.
 */
export function airborneRotationPrepareRated(
  model: AutoMovieCoreMotionAirborneRotation.IMassModel,
  shape: AutoMovieCoreMotionAirborneRotation.IShape,
  analytic: AutoMovieCoreMotionAirborneRotation.IRates,
  span: (IAutoMovieIntegrateAirborneRotation.IHistorySpan) | undefined,
): IAutoMovieIntegrateAirborneRotation.IHistory {
  return prepareAirborneShapeHistory(
    model,
    shape,
    AutoMovieCoreMotionAirborneRotation.DELTA,
    span,
    analytic,
  );
}
