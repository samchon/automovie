import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteField64,
} from "@automovie/interface";

import { prepareLocalHermiteField } from "../../internal/local-hermite-field/prepareLocalHermiteField";

/**
 * Local physical-station cubic Hermite fields from complete normalized open
 * paths. Fixed linear nonuniform quadratic derivative stencils commute with
 * exact Bernstein restriction. This is a different field from coefficientwise
 * monotone PCHIP: scalar overshoot, zero Jacobians and intersections remain
 * possible. The explicit ruled alternative uses two-path convex interpolation
 * with station C0 only. Source corners survive.
 */
export namespace AutoMovieGeometryLocalHermiteField64 {
  /**
   * Admit continuous open cubic paths and prepare linear physical derivative
   * weights. Source curves must already share a normalized correspondence chart
   * and orientation. Interior derivatives use the nonuniform quadratic stencil;
   * endpoints use unclipped one-sided quadratic derivatives, or the common
   * secant for exactly two paths. This preserves station positions and
   * physical dP/ds, not monotonicity or injectivity. Explicit ruled
   * interpolation instead uses only the two incident paths and their convex
   * blend. Its station jet chooses the right incident secant, or the last left
   * secant, as one normal authority; station continuity is C0 rather than C1.
   * Station spacing outside binary64 throws here. Derivatives and cell controls
   * outside it throw when they are read.
   */
  export function prepare(
    stations: readonly number[],
    paths: readonly IAutoMovieCubicBezierCurve64[],
    interpolation: "quadratic" | "ruled" = "quadratic",
  ): IAutoMovieLocalHermiteField64.IPrepared {
    return prepareLocalHermiteField(stations, paths, interpolation);
  }
}
