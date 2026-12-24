import type {
  IAutoMovieConstructionOutlineRange,
  IAutoMovieGeometryError,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineViewHermite";
import type { IAutoMovieViewHermite } from "../loft/IAutoMovieViewHermite";
import type { IAutoMovieViewPart } from "../loft/IAutoMovieViewPart";

/**
 * Explicit C2 source jets and sufficient scalar-range filtering of shared
 * quintic Hermite knot jets.
 */
export namespace AutoMovieGeometryViewHermite {
  /**
   * Admit requested normalized source jets and an optional sufficient scalar
   * hull bound.
   */
  export function create(
    spline: IAutoMovieNaturalCubicSpline,
    knots: readonly IAutoMovieViewPart.IKnot[],
    range: IAutoMovieConstructionOutlineRange | undefined,
  ): IAutoMovieResult<IAutoMovieViewHermite.ICurve, IAutoMovieGeometryError, null> {
    return implementation.create(spline, knots, range);
  }

  /** Scalar value, with the endpoint tangent beyond the closed source knot span. */
  export function value(
    curve: IAutoMovieViewHermite.ICurve,
    x: number,
  ): number {
    return implementation.value(curve, x);
  }

  /** First/second derivatives in the selected source parameter. */
  export function derivative(
    curve: IAutoMovieViewHermite.ICurve,
    x: number,
  ): [number, number] {
    return implementation.derivative(curve, x);
  }

  /** Value and both parameter derivatives from one selected original span. */
  export function read(
    curve: IAutoMovieViewHermite.ICurve,
    x: number,
  ): [number, number, number] {
    return implementation.read(curve, x);
  }

  /**
   * Value and first three derivatives for a frame driven by the tangent.
   * At a C2 knot the third derivative uses the right span, except at the
   * final knot where only the left span exists. Extensions are linear.
   */
  export function readThroughThird(
    curve: IAutoMovieViewHermite.ICurve,
    x: number,
  ): [number, number, number, number] {
    return implementation.read(curve, x, true);
  }

  /** Additional isolated zero-slope parameters strictly inside each source span. */
  export function critical(curve: IAutoMovieViewHermite.ICurve): number[] {
    return implementation.critical(curve);
  }
}
