import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

import { humanSeamKnot } from "../../internal/seam/seam-knot/humanSeamKnot";
import { humanSeamKnotAssemble } from "../../internal/seam/seam-knot/humanSeamKnotAssemble";
import { humanSeamKnotControls } from "../../internal/seam/seam-knot/humanSeamKnotControls";

/**
 * Knot jets of a uniform periodic cubic B-spline section, and the assembly of
 * a section from guides and sectors (rule J2).
 *
 * At a knot of spacing h the curve and its derivatives depend on the three
 * control points around it alone:
 *
 * ```text
 * p   = (P- + 4 P0 + P+) / 6
 * p'  = (P+ - P-) / (2 h)
 * p'' = (P- - 2 P0 + P+) / h^2
 * ```
 *
 * and the map is invertible, `P0 = p - h^2 p'' / 6`,
 * `P+- = p + h^2 p'' / 3 +- h p'`. So a guide that owns a knot owns its
 * point, tangent and curvature exactly by writing three control points, which
 * the global inverse filter of `AutoMovieGeometrySplineCurve.interpolate` cannot
 * do: there every control point depends on every sample. A sector between two
 * guide knots `g` and `g + k` keeps the control points `g + 2 .. g + k - 2`
 * of its own, `k - 3` of them, so a sector needs at least four spans to keep
 * any shape of its own; with four, one control point. Its own knots take
 * `P0 = p - h^2 p'' / 6` from the sector's curve, which reproduces the curve
 * exactly when the curve is itself a cubic spline on these knots and
 * otherwise is the fourth-order quasi-interpolant of it.
 *
 * The result is an ordinary chain section, `[x_0 .. x_{N-1}, z_0 .. z_{N-1}]`,
 * that every consumer reads unchanged; phases run `t = 2 pi u / N` and all
 * derivatives here are per radian of phase, so `h = 2 pi / N`.
 */
export namespace AutoMovieHumanSeamKnot {
  /**
   * Curve jet at a knot from its three control points.
   *
   * @param before Control point `P-`.
   * @param at Control point `P0`.
   * @param after Control point `P+`.
   * @param h Knot spacing in the derivative's parameter.
   */
  export function knot(
    before: readonly number[],
    at: readonly number[],
    after: readonly number[],
    h: number,
  ): IAutoMovieHumanSeamKnot.Jet {
    return humanSeamKnot(before, at, after, h);
  }

  /**
   * The three control points `[P-, P0, P+]` that give a knot a jet: the
   * inverse of {@link knot}.
   */
  export function controls(
    jet: IAutoMovieHumanSeamKnot.Jet,
    h: number,
  ): IAutoMovieHumanSeamKnot.ControlsResult {
    return humanSeamKnotControls(jet, h);
  }

  /**
   * A periodic section of N control points assembled from guides and the
   * sectors between them.
   *
   * Guide `j` writes the three control points about its knot from its jet
   * copied at its speed (`AutoMovieHumanSeam.adopt`); sector `j`, between
   * guide `j` and guide `j + 1` (cyclically), writes its own knots from its
   * curve. Refused: guides out of order, fewer than four spans between
   * consecutive guides, a sector count other than the guide count.
   *
   * @param count Control points N of the chain's section.
   * @param guides Guides by increasing knot, at least one.
   * @param sectors One per guide: sector j follows guide j.
   * @returns Section coefficients in the chain's spline layout.
   */
  export function assemble(
    count: number,
    guides: readonly IAutoMovieHumanSeamKnot.IGuide[],
    sectors: readonly IAutoMovieHumanSeamKnot.ISector[],
  ): number[] {
    return humanSeamKnotAssemble(count, guides, sectors);
  }
}
