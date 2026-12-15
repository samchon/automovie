import type { IAutoMovieHumanTrunkRows } from "@automovie/interface";

import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../../../internal/trunk/trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";
import { HUMAN_TRUNK_ROWS_MERGE } from "../../../internal/trunk/trunk-rows/HUMAN_TRUNK_ROWS_MERGE";
import { humanTrunkRowsStations } from "../../../internal/trunk/trunk-rows/humanTrunkRowsStations";

/**
 * The sampling rule of a trunk chain's layers: where its rows stand between
 * the chain's ends.
 *
 * A row is a layer of the chain's station rule, which is C2 through every
 * row, so the rows only have to be close enough that the rings' shape between
 * them is what the rule's spline gives. Every landmark station between the
 * ends is a row of its own, so each tape's site is a row, and the run between
 * two consecutive kept stations is cut into equal intervals, as few as keep
 * each one no wider than the spacing the caller's rule allows there. So
 * neighbouring rows inside a run are equally spaced, and the spacing changes
 * only at a kept station, by the ratio of the two runs' intervals.
 *
 * Kept stations closer than `MERGE` of the spacing are one row: two landmarks
 * a millimetre apart would otherwise put an interval a fifth of its
 * neighbours' between them, a step the C2 rule prints as a ring.
 *
 * The spacing here shares the body sampling pitch, with finer intervals
 * wherever the caller supplies a smaller local bound.
 */
export namespace AutoMovieHumanTrunkRows {
  /** Maximum trunk row spacing in millimetres, from the body sampling pitch. */
  export const MAX_GAP = HUMAN_TRUNK_ROWS_MAX_GAP;

  /** Share of the spacing under which two kept stations are one row. */
  export const MERGE = HUMAN_TRUNK_ROWS_MERGE;

  /**
   * The rows of a chain from its first station to its last.
   *
   * @param from The chain's first station, mm.
   * @param to The chain's last station, mm.
   * @param marks Landmark stations to keep, mm, in any order; those outside `(from, to)` are ignored.
   * @param spacing The spacing allowed at a station, mm: the rule of the chain, capped at `MAX_GAP`.
   * @returns Strictly rising stations from `from` to `to`.
   */
  export function stations(
    from: number,
    to: number,
    marks: readonly number[],
    spacing: IAutoMovieHumanTrunkRows.StationsSpacing,
  ): number[] {
    return humanTrunkRowsStations(from, to, marks, spacing);
  }
}
