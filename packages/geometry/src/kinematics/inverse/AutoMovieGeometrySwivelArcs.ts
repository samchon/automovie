import {
  type IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { arcAboveMargin } from "../../internal/swivel-arcs/arcAboveMargin";
import { combinedSinusoids } from "../../internal/swivel-arcs/combinedSinusoids";
import { complementArcs } from "../../internal/swivel-arcs/complementArcs";
import { fittedSinusoid } from "../../internal/swivel-arcs/fittedSinusoid";
import { leastSinusoidSwivel } from "../../internal/swivel-arcs/leastSinusoidSwivel";
import { prepareArcsCover } from "../../internal/swivel-arcs/prepareArcsCover";
import { prepareHoldingArc } from "../../internal/swivel-arcs/prepareHoldingArc";
import { prepareLowestSinusoid } from "../../internal/swivel-arcs/prepareLowestSinusoid";
import { prepareNearestOutsideArcs } from "../../internal/swivel-arcs/prepareNearestOutsideArcs";
import { scaledSinusoid } from "../../internal/swivel-arcs/scaledSinusoid";
import { sinusoidRoots } from "../../internal/swivel-arcs/sinusoidRoots";
import { unionArcs } from "../../internal/swivel-arcs/unionArcs";

/**
 * Sinusoids of a swivel and the arcs of swivels where they lie above a margin.
 * Whatever is turned about a fixed axis by a swivel `ψ` reads, in any fixed
 * linear measure, `a + b cos ψ + c sin ψ` (Rodrigues' formula): an entry of the
 * rotation, a coordinate of a point it carries. Such a sinusoid is fitted
 * exactly from its values at 0, 90 and 180 degrees, it exceeds a margin on the
 * one arc between its two arccos roots, and a union of such arcs over one turn
 * says which swivels some condition refuses. The box-excluded swivels read a
 * joint box's bounds this way, and a caller bounding a point carried by the
 * swivel (an elbow on its circle) reads its half-planes the same way.
 */
export namespace AutoMovieGeometrySwivelArcs {
  /**
   * The sinusoid through its values at swivels 0, 90 and 180 degrees.
   *
   * @param zero Its value at 0.
   * @param quarter Its value at 90.
   * @param half Its value at 180.
   * @returns The sinusoid.
   */
  export function fitted(
    zero: number,
    quarter: number,
    half: number,
  ): IAutoMovieSwivelArcs.ISinusoid {
    return fittedSinusoid(zero, quarter, half);
  }

  /**
   * A sinusoid times a number.
   *
   * @param f The sinusoid.
   * @param by The factor.
   * @returns `by · f`.
   */
  export function scaled(
    f: IAutoMovieSwivelArcs.ISinusoid,
    by: number,
  ): IAutoMovieSwivelArcs.ISinusoid {
    return scaledSinusoid(f, by);
  }

  /**
   * Two sinusoids combined.
   *
   * @param f The first.
   * @param u Its factor.
   * @param g The second.
   * @param v Its factor.
   * @returns `u·f + v·g`.
   */
  export function combined(
    f: IAutoMovieSwivelArcs.ISinusoid,
    u: number,
    g: IAutoMovieSwivelArcs.ISinusoid,
    v: number,
  ): IAutoMovieSwivelArcs.ISinusoid {
    return combinedSinusoids(f, u, g, v);
  }

  /**
   * The swivels where a sinusoid exceeds a margin.
   *
   * @param f The sinusoid.
   * @param margin The margin.
   * @returns The arc between its roots, degrees; every swivel when its least
   *   exceeds the margin; none when its greatest does not.
   */
  export function above(
    f: IAutoMovieSwivelArcs.ISinusoid,
    margin: number,
  ): IAutoMovieSwivelArcs.IArc | "all" | null {
    return arcAboveMargin(f, margin);
  }

  /**
   * The swivel at which a sinusoid is least: `a + R cos(ψ - φ)`, with `R =
   * hypot(b, c)` and `φ = atan2(c, b)`, is least at `φ + 180`.
   *
   * @param f The sinusoid.
   * @returns Degrees in (-180, 180]; null for a constant.
   */
  export function least(
    f: IAutoMovieSwivelArcs.ISinusoid,
  ): number | null {
    return leastSinusoidSwivel(f);
  }

  /**
   * Prepare a sinusoid's least value over intervals of swivels: the lesser of
   * its two ends, or its trough `a - R` where the interval holds the swivel of
   * it (`least`).
   *
   * @param f The sinusoid.
   * @returns A reader of the least value over the swivels from `low` to `high`
   *   degrees, `high` at least `low`.
   */
  export function prepareLowest(
    f: IAutoMovieSwivelArcs.ISinusoid,
  ): (low: number, high: number) => number {
    return prepareLowestSinusoid(f);
  }

  /**
   * The swivels where a sinusoid vanishes.
   *
   * @param f The sinusoid.
   * @returns Its roots, degrees in [0, 360): two, one where they meet, or none
   *   when it keeps one sign or is constant.
   */
  export function roots(
    f: IAutoMovieSwivelArcs.ISinusoid,
  ): number[] {
    return sinusoidRoots(f);
  }

  /**
   * Arcs merged into disjoint intervals covering one full turn from 0 and the
   * one after it, so an interval starting in [0, 360) lies in the union exactly
   * when one merged interval holds it.
   *
   * @param arcs The arcs, degrees, any turn.
   * @returns The merged intervals in order, or every swivel when they cover a
   *   turn.
   */
  export function union(
    arcs: readonly IAutoMovieSwivelArcs.IArc[],
  ): IAutoMovieSwivelArcs.IArc[] | "all" {
    return unionArcs(arcs);
  }

  /**
   * Prepare whether every swivel of an interval lies in a union.
   *
   * @param merged The union (`union`).
   * @returns A reader of whether one merged interval holds the swivels from
   *   `low` to `high` degrees, `high` at most a turn after `low`.
   */
  export function prepareCovers(
    merged: readonly IAutoMovieSwivelArcs.IArc[] | "all",
  ): (low: number, high: number) => boolean {
    return prepareArcsCover(merged);
  }

  /**
   * Prepare the swivel nearest a given one that lies outside a union.
   *
   * @param merged The union (`union`).
   * @returns A reader of the swivel, degrees: itself when outside, else the
   *   nearer end of the merged interval holding it, degrees in that interval's
   *   turn; null when the union is every swivel.
   */
  export function prepareNearest(
    merged: readonly IAutoMovieSwivelArcs.IArc[] | "all",
  ): (swivel: number) => number | null {
    return prepareNearestOutsideArcs(merged);
  }

  /**
   * The swivels outside a union: the gaps between its merged arcs over one turn
   * from 0, a gap across 360 kept whole.
   *
   * @param merged The union (`union`), or every swivel.
   * @returns The disjoint arcs outside it, degrees, each starting in [0, 360);
   *   every swivel as one turn from 0 when the union is empty; none when it is
   *   every swivel.
   */
  export function complement(
    merged: readonly IAutoMovieSwivelArcs.IArc[] | "all",
  ): IAutoMovieSwivelArcs.IArc[] {
    return complementArcs(merged);
  }

  /**
   * Prepare the arc of a list that holds a swivel, taken in the swivel's own
   * turn.
   *
   * @param arcs Disjoint arcs, degrees, any turn.
   * @returns A reader of the arc holding a swivel, degrees, shifted by whole
   *   turns to the swivel's; none when no arc holds it.
   */
  export function prepareHolding(
    arcs: readonly IAutoMovieSwivelArcs.IArc[],
  ): (swivel: number) => IAutoMovieSwivelArcs.IArc | null {
    return prepareHoldingArc(arcs);
  }
}
