import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanSeam,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

import { humanSeamAdopt } from "../../internal/seam/seam/humanSeamAdopt";
import { humanSeamArc } from "../../internal/seam/seam/humanSeamArc";
import { humanSeamDefect } from "../../internal/seam/seam/humanSeamDefect";
import { humanSeamExact } from "../../internal/seam/seam/humanSeamExact";
import { humanSeamHermite } from "../../internal/seam/seam/humanSeamHermite";
import { humanSeamMeasure } from "../../internal/seam/seam/humanSeamMeasure";
import { humanSeamMeasureArc } from "../../internal/seam/seam/humanSeamMeasureArc";
import { humanSeamPublish } from "../../internal/seam/seam/humanSeamPublish";
import { humanSeamQuintic } from "../../internal/seam/seam/humanSeamQuintic";
import { humanSeamReflect } from "../../internal/seam/seam/humanSeamReflect";
import { humanSeamRibbon } from "../../internal/seam/seam/humanSeamRibbon";
import { humanSeamSquare } from "../../internal/seam/seam/humanSeamSquare";
import { humanSeamViolations } from "../../internal/seam/seam/humanSeamViolations";

/**
 * The shared joining mathematics of divided parts: how an owner publishes a
 * seam's jet, how a neighbour copies it, and how a seam is measured.
 *
 * - J1, curves: the owner publishes `(p, T, kappa N)` by arclength
 *   ({@link publish}); a neighbour of parameter speed `lambda` and tangential
 *   acceleration `mu` writes `q_v = lambda T`, `q_vv = lambda^2 kappa N + mu T`
 *   ({@link adopt}). The curve so copied has the owner's point, tangent line
 *   and curvature vector whatever `lambda > 0` and `mu`: the curvature of a
 *   parametric curve is the part of `q_vv` across `q_v` over `|q_v|^2`.
 * - J4, surface ribbons: across a seam curve `c(t)` with the owner's cross
 *   derivatives `D1`, `D2` and `d_t D1`, a neighbour leaves along
 *   `q_w = alpha D1 + beta c'` (G1 for `alpha > 0`, since it stays in the
 *   owner's tangent plane) and bends by
 *   `q_ww = alpha^2 D2 + 2 alpha beta d_t D1 + beta^2 c''` (G2: its normal
 *   part is the owner's second fundamental form in that direction, the chain
 *   rule of `P(t + beta w, w alpha)`); see {@link ribbon}.
 * - J6, reflection: a mirrored piece mirrors every vector and reverses its
 *   along parameter, so `along` and `twist` change sign and the outward
 *   orientation is kept ({@link reflect}).
 * - J8, observation: gap, normal angle and the jump of normal curvature in
 *   the plane normal to the seam's tangent ({@link measure}).
 *
 * Knot jets and sector assembly (J2) live in `AutoMovieHumanSeamKnot`, and
 * the station rule along a chain (J3) in `AutoMovieGeometrySeamStation`.
 * Vectors are plain arrays of any dimension unless a function says 3.
 */
export namespace AutoMovieHumanSeam {
  /**
   * Unit tangent and curvature vector of a curve from its first and second
   * derivatives in any parameter: `T = d1 / |d1|` and
   * `kappa N = (d2 - (d2 . T) T) / |d1|^2`.
   *
   * A zero first derivative is read as speed 1, so a degenerate end yields a
   * zero tangent rather than NaN. The operation order is the one the
   * appendage strip has always used, so its rows are unchanged bit for bit.
   *
   * @param d1 First derivative.
   * @param d2 Second derivative, in the same parameter.
   * @returns `[T, kappa N]`.
   */
  export function arc(
    d1: readonly number[],
    d2: readonly number[],
  ): IAutoMovieHumanSeamConstruction.ArcResult {
    return humanSeamArc(d1, d2);
  }

  /**
   * The jet an owner publishes for a curve point (J1): its point, unit
   * tangent and curvature vector, free of the owner's parameter.
   *
   * @param point Point, mm.
   * @param d1 First derivative in the owner's parameter.
   * @param d2 Second derivative in the owner's parameter.
   */
  export function publish(
    point: readonly number[],
    d1: readonly number[],
    d2: readonly number[],
  ): IAutoMovieArcLengthJet {
    return humanSeamPublish(point, d1, d2);
  }

  /**
   * A neighbour's parametric jet copied from an owner's arclength jet (J1):
   * `q_v = lambda T` and `q_vv = lambda^2 kappa N + mu T`.
   *
   * `lambda` is the neighbour's speed in mm per unit of its own parameter at
   * the seam, `mu` its tangential acceleration; neither changes the geometry
   * the neighbour meets, only how its parameter runs through it.
   *
   * @param jet The owner's published jet.
   * @param lambda Parameter speed; positive for a regular copy, 0 only where
   *   the neighbour itself degenerates to a point (a zero-length strip edge).
   * @param mu Tangential acceleration; 0 leaves `q_vv` across the tangent.
   * @returns `[q, q_v, q_vv]`.
   */
  export function adopt(
    jet: IAutoMovieArcLengthJet,
    lambda: number,
    mu: number | undefined = undefined,
  ): IAutoMovieHumanSeamConstruction.AdoptResult {
    return humanSeamAdopt(jet, lambda, mu);
  }

  /**
   * Cross derivatives of a ribbon leaving an owner's surface across a seam
   * (J4): `q_w = alpha D1 + beta c'` and
   * `q_ww = alpha^2 D2 + 2 alpha beta d_t D1 + beta^2 c''`.
   *
   * @param owner The owner's jet at the seam point: `along` is `c'`,
   *   `alongSecond` `c''`, `across` `D1`, `acrossSecond` `D2`, `twist` `d_t D1`.
   * @param alpha Share of the owner's cross derivative, positive so the
   *   ribbon leaves the owner instead of folding back into it.
   * @param beta Share of the seam's own tangent, the ribbon's lean along it.
   * @returns `[q_w, q_ww]`.
   */
  export function ribbon(
    owner: IAutoMovieHumanSeam.ISurfaceJet,
    alpha: number,
    beta: number,
  ): IAutoMovieHumanSeamConstruction.RibbonResult {
    return humanSeamRibbon(owner, alpha, beta);
  }

  /**
   * A chart direction leaving a curve on a surface square to it on the skin
   * (J4 in the surface's chart): `w = D1 + beta c'` with
   * `beta = -<D1, c'> / <c', c'>` in the first fundamental form
   * `[E, F, G]` of the chart's two coordinates, so `w` is `D1` with its part
   * along the curve removed in the metric of the skin, not of the chart.
   *
   * A chart whose coordinates differ in scale (phase in radians against
   * station in mm) turns a direction square in the chart far off square on
   * the skin; near where the curve runs along one coordinate the turned
   * direction then swings through a right angle within a tiny step. Here
   * `alpha = 1` keeps `w` on `D1`'s side of the curve.
   *
   * @param metric `[E, F, G]`: dot products of the surface's derivatives
   *   along the first and second chart coordinates.
   * @param cross `D1`, a chart direction across the curve on the side to leave toward.
   * @param along `c'`, the curve's chart tangent.
   * @returns `w` in the same chart coordinates.
   */
  export function square(
    metric: IAutoMovieHumanSeamConstruction.SquareMetric,
    cross: IAutoMovieHumanSeamConstruction.SquareCross,
    along: IAutoMovieHumanSeamConstruction.SquareAlong,
  ): IAutoMovieHumanSeamConstruction.SquareResult {
    return humanSeamSquare(metric, cross, along);
  }

  /**
   * A surface jet mirrored across a coordinate plane (J6): every vector's
   * `axis` component changes sign, and `along` and `twist` change sign as
   * well, because the mirrored piece runs its along parameter backward to
   * keep its outward orientation.
   *
   * @param jet Jet of the canonical side.
   * @param axis Mirrored coordinate, 2 for the body's lateral `z`.
   */
  export function reflect(
    jet: IAutoMovieHumanSeam.ISurfaceJet,
    axis: number | undefined = undefined,
  ): IAutoMovieHumanSeam.ISurfaceJet {
    return humanSeamReflect(jet, axis);
  }

  /**
   * Readings between two curve pieces meeting at a point: gap, angle between
   * their unit tangents and the length of the difference of their curvature
   * vectors. Both jets run in the same direction through the point.
   */
  export function measureArc(
    before: IAutoMovieArcLengthJet,
    after: IAutoMovieArcLengthJet,
  ): IAutoMovieHumanSeamConstruction.IMeasure {
    return humanSeamMeasureArc(before, after);
  }

  /**
   * Readings between an owner's and a neighbour's surface at one seam point
   * (J8): gap, angle between the normals `along x across`, and the jump of
   * normal curvature in the plane normal to the seam's tangent.
   *
   * The normal curvature in the unit direction `w` across the seam in the
   * tangent plane is the second fundamental form there,
   * `a^2 L + 2 a b M + b^2 N` with `w = a P_along + b P_across` and
   * `L, M, N` the second derivatives' normal components; it depends on the
   * surface alone, not on how either piece parameterises it. Both jets must
   * run `along` the same way and `across` away from the owner, so normals
   * that agree mean a shared tangent plane and opposite ones a fold. 3D only.
   */
  export function measure(
    owner: IAutoMovieHumanSeam.ISurfaceJet,
    neighbour: IAutoMovieHumanSeam.ISurfaceJet,
  ): IAutoMovieHumanSeamConstruction.IMeasure {
    return humanSeamMeasure(owner, neighbour);
  }

  /**
   * What a reading fails of its declared continuity: one line per failed
   * order, empty when the seam holds. G0 judges the gap, G1 the angle as
   * well, G2 the curvature jump as well.
   */
  export function violations(
    reading: IAutoMovieHumanSeamConstruction.IMeasure,
    continuity: IAutoMovieHumanSeam.Continuity,
    tolerance: IAutoMovieHumanSeamConstruction.ITolerance,
  ): string[] {
    return humanSeamViolations(reading, continuity, tolerance);
  }

  /**
   * Tolerance of a seam that is copied, not approximated, at a length scale:
   * a billionth of the scale for the gap, a billionth of a radian for the
   * angle and a billionth over the scale for the curvature. Copying runs a
   * few dozen double operations, so rounding stays near 1e-14 of the scale;
   * the limits sit five orders above it and far below any modelled feature.
   *
   * @param scale Length of the piece, mm.
   */
  export function exact(
    scale: number,
  ): IAutoMovieHumanSeamConstruction.ITolerance {
    return humanSeamExact(scale);
  }

  /**
   * The normal component of the mismatch between a parent's and a child's
   * derivative leaving a shared ring, `N . (D_p - D_c)`: the change a G1 join
   * must give the child's derivative along the ring's normal. The event join
   * divides it by `N . m`, the in-plane normal's share of `N`, for the
   * smallest in-plane change that meets the parent's tangent plane. 3D only.
   */
  export function defect(
    N: readonly number[],
    parent: readonly number[],
    child: readonly number[],
  ): number {
    return humanSeamDefect(N, parent, child);
  }

  /**
   * Quintic Hermite span between two owners' jets in one shared parameter:
   * each end's value, first and second derivative per unit of that parameter
   * (`[value, d1, d2]`, any dimension), the span `h` long, read at `u` in
   * `[0, 1]`. It reproduces both jets exactly, so the span is C2 to both
   * owners whatever they are (a J1 or J3 copy at the owners' own speed); a
   * jet whose second derivative is zero is a natural end. Outside `[0, 1]`
   * it holds the end values.
   *
   * @param lo The lower owner's jet at `u = 0`.
   * @param hi The upper owner's jet at `u = 1`.
   * @param h Length of the span in the jets' parameter.
   * @param u Place in the span.
   */
  export function quintic(
    lo: readonly (readonly number[])[],
    hi: readonly (readonly number[])[],
    h: number,
    u: number,
  ): number[] {
    return humanSeamQuintic(lo, hi, h, u);
  }

  /**
   * Cubic Hermite from `a` to `b` with end derivatives `ta`, `tb` at unit
   * parameter u: the G1 column a web or strip draws between two pieces when
   * each end derivative is a copied `lambda T`.
   */
  export function hermite(
    a: readonly number[],
    ta: readonly number[],
    b: readonly number[],
    tb: readonly number[],
    u: number,
  ): number[] {
    return humanSeamHermite(a, ta, b, tb, u);
  }
}
