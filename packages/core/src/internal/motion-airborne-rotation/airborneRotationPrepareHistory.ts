import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import { AutoMovieCoreMotionAirborneRotation } from "../../motion/trajectory/AutoMovieCoreMotionAirborneRotation";
import { prepareAirborneShapeHistory } from "../airborne-motion/airborne-shape-history/prepareAirborneShapeHistory";

/**
 * A shape's history: at each second, the composite inertia of the posed bones
 * and the relative momentum from the bones `DELTA` either side, second order in
 * `DELTA` for a sufficiently smooth shape. Each reduction poses the parts
 * once, sharing their transformed centres with the mass-weighted centre. The
 * two fixed boundary stencils are read at preparation.
 */
export function airborneRotationPrepareHistory(
  model: AutoMovieCoreMotionAirborneRotation.IMassModel,
  shape: AutoMovieCoreMotionAirborneRotation.IShape,
  span: (IAutoMovieIntegrateAirborneRotation.IHistorySpan) | undefined,
): IAutoMovieIntegrateAirborneRotation.IHistory {
  return prepareAirborneShapeHistory(
    model,
    shape,
    AutoMovieCoreMotionAirborneRotation.DELTA,
    span,
  );
}
