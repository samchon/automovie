import type { IAutoMovieDisplayRows } from "@automovie/interface";

import { DISPLAY_ROW_LANES } from "./DISPLAY_ROW_LANES";

/**
 * Allocate a performer's rows on a consumer's clock, every lane +0 until
 * written.
 *
 * @param clock The clock and the parts, which the rows keep.
 * @returns The rows.
 */
export function createDisplayRows(
  clock: Omit<IAutoMovieDisplayRows, "values">,
): IAutoMovieDisplayRows {
  return {
    ...clock,
    values: new Float64Array(
      clock.frames *
        clock.offsets.length *
        (clock.order.length + 1) *
        DISPLAY_ROW_LANES,
    ),
  };
}
