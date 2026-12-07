import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import { AutoMovieEngineMotionAirborneRotation } from "../../motion/AutoMovieEngineMotionAirborneRotation";
import { prepareAirborneShapeHistory } from "../airborne-motion/airborne-shape-history/prepareAirborneShapeHistory";

/**
 * Build a history from actual simultaneous bone rates where the explicit
 * producer supplies them; unsupported instants retain the original millisecond
 * stencil. The producer takes the shape evaluation at the requested instant
 * and derives rates for those root-frame bones under unchanged model and
 * curve prerequisites.
 */
export function airborneRotationPrepareRated(
  model: AutoMovieEngineMotionAirborneRotation.IMassModel,
  shape: AutoMovieEngineMotionAirborneRotation.IShape,
  analytic: AutoMovieEngineMotionAirborneRotation.IRates,
  span: (IAutoMovieIntegrateAirborneRotation.IHistorySpan) | undefined,
): IAutoMovieIntegrateAirborneRotation.IHistory {
  return prepareAirborneShapeHistory(
    model,
    shape,
    AutoMovieEngineMotionAirborneRotation.DELTA,
    span,
    analytic,
  );
}
