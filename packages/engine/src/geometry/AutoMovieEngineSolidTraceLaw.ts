import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import { solidTraceLawArc } from "../internal/solid-trace/solidTraceLawArc";
import { solidTraceLawOf } from "../internal/solid-trace/solidTraceLawOf";

/**
 * The parameter laws of an intersection trace
 * (`AutoMovieEngineSolidIntersection`): the fourth equation `g(P, phi, t) = 0`
 * that fixes which point of the curve a parameter `t` names, with the
 * derivatives the trace's Newton step and its second-order prediction read.
 *
 * Phase gives g=phi-t; angle gives g=(P-c).m(t), a rotating plane equation
 * whose branch is selected by the seed/continuation. Requested arc mode uses
 * g=(P-Q(t)).Q'(t), the normal plane of a periodic spline through samples at
 * uniform accumulated chord distances. That guide parameter approximates
 * arclength on the realized intersection.
 */
export namespace AutoMovieEngineSolidTraceLaw {
  /**
   * The reference-guide law used for approximate arclength parameterization
   * through uniformly spaced accumulated-chord samples. The periodic cubic
   * B-spline `Q` through them (`AutoMovieEngineSplineCurve`'s interpolation,
   * component by component), and `g = (P - Q(t)) . Q'(t)`, whose zero is the
   * point's foot on `Q`. With `P' = A_s s' + A_phi phi'`: `g_t = -Q' . Q' + (P -
   * Q) . Q''` and, past the terms of `J x''` and `Q_A . Q'`, `d^2 g / dt^2`
   * keeps `2 P' . Q'' - 3 Q' . Q'' + (P - Q) . Q'''`.
   *
   * @param points The accumulated-chord samples of the closed walk, mm.
   * @returns The law.
   */
  export function arc(
    points: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieSolidTraceLaw.ILaw {
    return solidTraceLawArc(points);
  }

  /**
   * The law of the phase or the angle parameter; the arc parameter's law needs
   * the walked loop ({@link arc}).
   *
   * @param parameter The parameter.
   * @returns The law, or null for the arc parameter or a degenerate axis.
   */
  export function of(
    parameter: IAutoMovieSolidIntersection.IParameter,
  ): IAutoMovieSolidTraceLaw.ILaw | null {
    return solidTraceLawOf(parameter);
  }
}
