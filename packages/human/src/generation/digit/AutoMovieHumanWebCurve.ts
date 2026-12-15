import type {
  AutoMovieVector3Tuple,
  IAutoMovieArcLengthJet,
  IAutoMovieHumanWebCurve,
} from "@automovie/interface";

import { HUMAN_WEB_CURVE_H } from "../../internal/shape-curves/web-curve/HUMAN_WEB_CURVE_H";
import { humanWebCurveLeaving } from "../../internal/shape-curves/web-curve/humanWebCurveLeaving";
import { humanWebCurveSampled } from "../../internal/shape-curves/web-curve/humanWebCurveSampled";

/**
 * The two curve readings a web's surface needs: a station curve's jet at a
 * chain's end ring by arclength (the jet a column copies from its parent and
 * child), and a curve read by its depth along a direction (a web's rows are
 * level sets of that depth).
 */
export namespace AutoMovieHumanWebCurve {
  /** Station step of a surface derivative, mm. */
  export const H = HUMAN_WEB_CURVE_H;

  /**
   * A station curve's jet at a chain's end ring from three samples a step `H`
   * apart going in: the one-sided three-point first and second derivatives,
   * published by arclength. `sense` -1 reads the curve leaving the ring
   * outward (a parent), 1 entering it (a child).
   */
  export function leaving(
    on: AutoMovieVector3Tuple,
    inner: AutoMovieVector3Tuple,
    deep: AutoMovieVector3Tuple,
    sense: number,
  ): IAutoMovieArcLengthJet {
    return humanWebCurveLeaving(on, inner, deep, sense);
  }

  /**
   * A curve read by its depth along a direction from its start: the point where
   * it first reaches a depth, so a web's rows are level sets of that depth. A
   * curve that leaves its start across the direction (a saddle's own column)
   * reaches its first depths at their square root. Past its ends it runs on
   * along its end tangents.
   */
  export function sampled(
    curve: IAutoMovieHumanWebCurve.SampledCurve,
    direction: AutoMovieVector3Tuple,
  ): IAutoMovieHumanWebCurve.SampledResult {
    return humanWebCurveSampled(curve, direction);
  }
}
