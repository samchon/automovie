import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicRecentreAxis } from "../../../internal/conic/conic-recentre/humanConicRecentreAxis";
import { humanConicRecentrePhase } from "../../../internal/conic/conic-recentre/humanConicRecentrePhase";
import { humanConicRecentreShift } from "../../../internal/conic/conic-recentre/humanConicRecentreShift";

/**
 * A conic family re-expressed about another origin line in its own section planes: the same skin, read from a path point moved within
 * each plane.
 *
 * What the origin is to a section (`AutoMovieHumanConicSection.resolve`, `AutoMovieGeometryViewChain.of` and `read`):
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
