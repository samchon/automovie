import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicRecentreAxis } from "../internal/conic/conic-recentre/humanConicRecentreAxis";
import { humanConicRecentrePhase } from "../internal/conic/conic-recentre/humanConicRecentrePhase";
import { humanConicRecentreShift } from "../internal/conic/conic-recentre/humanConicRecentreShift";

/**
 * A conic family re-expressed about another origin line in its own section planes: the same skin, read from a path point moved within
 * each plane.
 *
 * What the origin is to a section (`AutoMovieHumanConicSection.resolve`, `AutoMovieEngineViewChain.of` and `read`):
 * - an extreme anchor's two numbers are its chart coordinates about the path point, so they shift with it; a median share, an
 *   inflection's share and turn, a feature's chord numbers and every shoulder are read on the anchors' own triangle or chord and do not
 *   change;
 * - an extreme's tangent takes its sense from the sign of its own coordinate, so the origin must stay between the two `u` extremes and
 *   between the two `v` extremes;
 * - a `mid` anchor stands on the chart's line `v = 0`, and a mirror layout reflects in it, so such a family's origin moves along `u` only;
 * - each guide's touch offset is held within 0.92 of the way to its neighbours' coordinates, measured from the origin, so a section whose
 *   guide stands at that bound before or after the move is not the same point set and is refused;
 * - the chart's phase is the polar angle about the path point, so every address given in the chart (a relief's window, a port loop, a
 *   seed, a rail's phases) moves by `phase`, and the section must stay star-shaped about the new point.
 *
 * Between knots a field is the natural cubic through its knot values, and the natural cubic is linear in its values, so the re-expressed
 * family is the same surface at every station exactly when the origin line is itself the natural cubic through its own knot shifts on the
 * family's knots: `axis` builds that line on the base path, with the section planes and their chart directions unchanged.
 *
 * Not exact, and so not done here: a relief's height net is a tensor spline over station and phase, and the phase map depends on the
 * station and the radius, so a mapped window is no longer a rectangle and its net must be fitted again; a closed tip shrinks its section
 * about the path point, so a re-centred tip is another cap.
 */
export namespace AutoMovieHumanConicRecentre {
  /**
   * The family's knot values about the new origin line: every extreme's `u` less the line's `u` and its `v` less the line's `v`; shares,
   * turns and shoulders as given.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A point's coordinates about a moved origin are its coordinates less the move; every dependent anchor and shoulder is defined on the extremes' own triangle and is unchanged.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the extremes, then the admission of both sections at every knot and at every middle between two knots.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses a `v` move of a family that stands on its median line, an origin that leaves the extremes' span, a guide at its box bound before or after, and a section no longer star-shaped; nothing is clamped to pass.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in fields times knots.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure re-expression coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh rows.
   */
  export function shift(
    family: IAutoMovieHumanConicRecentre.IFields,
    line: IAutoMovieHumanConicRecentre.ILine,
  ): number[][] {
    return humanConicRecentreShift(family, line);
  }

  /**
   * The base path with its origin moved along the origin line, every section plane and chart direction kept: at a station the origin
   * is `o + cu u + cv v`, `cu` and `cv` the natural cubics through the line's knot shifts. Where the base gives its jet, the moved
   * path gives its own by the product rule.
   *
   * @evidence contracts/development/implementation.md#principled-implementation `o' = o + cu u + cv v`, so `o'_1 = o_1 + cu_1 u + cu u_1 + cv_1 v + cv v_1` and `o'_2 = o_2 + cu_2 u + 2 cu_1 u_1 + cu u_2 + cv_2 v + 2 cv_1 v_1 + cv v_2`; `u`, `v` and their derivatives are the base's.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One wrapper over the base's `at` and `jet`.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A base without a jet yields none; a selected coordinate is converted by the engine's own jet conversion from the station jet.
   * @evidence contracts/development/implementation.md#efficient-algorithms One base read and two spline reads per query.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Both callbacks share the two prepared splines.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The axis retains the base and two knot-sized splines.
   */
  export function axis(
    base: IAutoMovieViewAxis.IAxis,
    knots: readonly number[],
    line: IAutoMovieHumanConicRecentre.ILine,
  ): IAutoMovieViewAxis.IAxis {
    return humanConicRecentreAxis(base, knots, line);
  }

  /**
   * The phase about the new origin of the skin point that stands at `phase` about the base path point, at one station: the chart map
   * every address given in the family's chart goes through.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The point `r(t) (cos t, sin t)` of the base section, less the origin's move, read as a polar angle.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One section read and one `atan2`.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A section the engine does not admit is refused; the angle is returned in [0, 2 pi) with no branch chosen for the caller.
   * @evidence contracts/development/implementation.md#efficient-algorithms One field read per field and one chain preparation.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work Each call serves one address.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one number.
   */
  export function phase(
    family: IAutoMovieHumanConicRecentre.IFields,
    line: IAutoMovieHumanConicRecentre.ILine,
    station: number,
    phase: number,
  ): number {
    return humanConicRecentrePhase(family, line, station, phase);
  }
}
