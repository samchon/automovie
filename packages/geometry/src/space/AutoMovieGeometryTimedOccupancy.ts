import type { IAutoMovieTimedOccupancy } from "@automovie/interface";

import { joinTimedOccupancy } from "../internal/timed-occupancy/joinTimedOccupancy";

/** Find volumes that are occupied at the same time and in the same place. */
export namespace AutoMovieGeometryTimedOccupancy {
  /**
   * Every pair of items whose closed intervals and closed world boxes both
   * meet, with the interval they share.
   *
   * A sort-and-sweep along time, ported from Scalable-CCD's `sort_and_sweep`:
   * items are sorted by start, and each is compared only with the later items
   * that start no later than it ends, so pairs that never coexist are skipped
   * without reading their boxes. Items that only touch, in time or in space,
   * are a pair. The pairs and counts are the same for any order of `items`.
   *
   * @param items The occupied volumes; ids are unique.
   * @returns The pairs by `a`, then `b`, and how many pairs were tested and
   *   skipped.
   * @throws {Error} When an id repeats, an interval is not finite and ordered,
   *   or a box is not finite with `min` ≤ `max`.
   */
  export function join(
    items: readonly IAutoMovieTimedOccupancy.IItem[],
  ): IAutoMovieTimedOccupancy.IResult {
    return joinTimedOccupancy(items);
  }
}
