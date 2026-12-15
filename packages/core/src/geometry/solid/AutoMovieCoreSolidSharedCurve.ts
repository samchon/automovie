import type { IAutoMovieSolidSharedCurve } from "@automovie/interface";

import { SOLID_SHARED_CURVE_GRID } from "../../internal/solid-join/SOLID_SHARED_CURVE_GRID";
import { SOLID_SHARED_CURVE_ROUNDING } from "../../internal/solid-join/SOLID_SHARED_CURVE_ROUNDING";
import { SOLID_SHARED_CURVE_STEPS } from "../../internal/solid-join/SOLID_SHARED_CURVE_STEPS";
import { solidSharedCurveCreate } from "../../internal/solid-join/solidSharedCurveCreate";

/**
 * A join's contact as a declared closed loop on the host that both surfaces
 * share, in place of a traced intersection: the curve of a mixed join, along
 * which the part runs on from the host where the two are tangent and crosses it
 * elsewhere.
 *
 * A trace solves `A = B` with the Jacobian `[A_s, A_phi, -B_y, -B_theta]`,
 * which is singular where the two normals are parallel, so a contact that is
 * tangential over an arc cannot be traced however it is parameterized. A shared
 * boundary needs no trace: one owner supplies the loop `x(t) = (y(t),
 * theta(t))` on the host's chart with two derivatives (a port curve, a face's
 * skin cut by a surface fixed in a frame), and the part passes through it by
 * construction. The curve is then `C(t) = B(x(t))` with `C' = B_y y' + B_theta
 * theta'` and `C'' = Q_B + B_y y'' + B_theta theta''` exactly, and the part's
 * preimage is the foot of `C(t)` on the part, solved by Newton on `A_s . (A -
 * C) = 0`, `A_phi . (A - C) = 0`, a problem that stays regular at any angle
 * between the surfaces. The part's rates solve `I_A (s', phi') = (A_s . C',
 * A_phi . C')` and `I_A (s'', phi'') = (A_s . (C'' - Q_A), A_phi . (C'' -
 * Q_A))`, exact where the loop lies on the part and within the gap's order
 * where it stands off by less than the tolerance.
 *
 * What the surfaces decide, with no arc declared: the turn between the two
 * outward normals at each point is the fold's angle, which a `fold` width law
 * reads (`AutoMovieCoreConstructionWidths`); a point where the tangent planes
 * meet under `grazing` is on a smooth arc and any other on a fold arc (`arc`).
 * What the loop decides is only what the normals cannot (`toward`): the host's
 * rail stands outside the loop at every point, and on a smooth arc the part's
 * rail stands where the part runs on from the host across the loop. On a fold
 * arc the part's side is the normals' own, as a traced join reads it. The two
 * readings of the part's side agree wherever both are defined and the part
 * rises from the host inside the loop; a part whose side reverses between
 * neighbouring points passes under its host along an arc and is refused.
 */
export namespace AutoMovieCoreSolidSharedCurve {
  /** Newton steps of one foot. */
  export const STEPS: number = SOLID_SHARED_CURVE_STEPS;

  /**
   * Relative size of the last foot step, of one millimetre plus the point's
   * distance from the origin, as `AutoMovieCoreSolidRail.ROUNDING`.
   */
  export const ROUNDING: number = SOLID_SHARED_CURVE_ROUNDING;

  /**
   * The grid a foot starts from where no start is given: stations by phases
   * over the part's declared domain.
   */
  export const GRID: [number, number] = SOLID_SHARED_CURVE_GRID;

  /**
   * Build the shared contact of a part and a host along a declared loop.
   *
   * @param input The surfaces, the loop and the limits.
   * @returns The contact, or null with one diagnostic.
   */
  export function create(
    input: IAutoMovieSolidSharedCurve.IInput,
  ): IAutoMovieSolidSharedCurve.IResult {
    return solidSharedCurveCreate(input);
  }
}
