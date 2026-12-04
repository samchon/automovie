import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

import * as implementation from "../internal/loft/engineConvexSupportLoft";

/** Realize authored cubic support fields as open lateral geometry. */
export namespace AutoMovieEngineConvexSupportLoft {
  /**
   * Return whether the six numeric support-loft controls lie in Engine's
   * supported domains. Tolerance and work caps are positive, the direction sine
   * lies strictly between zero and one, and a zero event budget is valid. This
   * check does not compare the plane cap with a recipe.
   */
  export function isValidControls(
    controls: IAutoMovieRealizeConvexSupportLoft.IControls,
  ): boolean {
    return implementation.isValidControls(controls);
  }

  /**
   * Generate a new open lateral mesh from compact cubic support coefficients.
   * Sections intersect fixed oriented unit half-planes in XZ. Feasible
   * algebraic boundary events preserve changes in active constraints; they are
   * not physical branch or cavity observations. Native binary64 root/incidence
   * classification remains numerical, with explicit refusal for unresolved
   * charts and budgets. Normals come from the same face equations; caps and
   * interior are not emitted. The face chord bound covers interpolation within
   * the numerical partition, separately from uncertified event isolation,
   * boundary roundoff and source fit.
   */
  export function realize(
    input: IAutoMovieRealizeConvexSupportLoft.IInput,
  ): IAutoMovieRealizeConvexSupportLoft.IResult {
    return implementation.realize(input);
  }
}
