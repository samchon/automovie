import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieTimedOccupancy,
} from "@automovie/interface";

import { joinTimedOccupancy } from "../internal/timed-occupancy/joinTimedOccupancy";

/** Find volumes that are occupied at the same time and in the same place. */
export namespace AutoMovieGeometryTimedOccupancy {
  /**
   * Every pair of items whose closed intervals and closed world boxes both
   * meet, with the interval they share.
   *
   * A sort-and-sweep along time, ported from Scalable-CCD's `sort_and_sweep`:
   * items are sorted by start, and each can only meet the later items that
   * start no later than it ends, so pairs that never coexist are skipped
   * without reading their boxes. Where many items coexist, a sweep along an
   * axis of space leaves out pairs that lie apart there. Items that only touch,
   * in time or in space, are a pair. The pairs and counts are the same for any
   * order of `items`.
   *
   * @param items The occupied volumes; ids are unique.
   * @returns The pairs by `a`, then `b`, and how many pairs share a time
   *   (`tested`) and share none (`skipped`). The boxes of fewer than `tested`
   *   can have been compared. An item that repeats an id, ends before it starts
   *   or has an inverted box is told and left out, and the others are joined.
   */
  export function join(
    items: readonly IAutoMovieTimedOccupancy.IItem[],
  ): IAutoMovieResult<
    IAutoMovieTimedOccupancy.IResult,
    IAutoMovieConstraintError
  > {
    return joinTimedOccupancy(items);
  }
}
