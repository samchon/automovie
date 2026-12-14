import type { IAutoMovieDisplayRows } from "@automovie/interface";

import { DISPLAY_ROW_LANES } from "./DISPLAY_ROW_LANES";

/**
 * The first lane of a row at an instant: `((f·S + s)·(P + 1) + row)·8`.
 *
 * @param rows The performer's rows.
 * @param frame The frame index `f`.
 * @param sample The sub-sample index `s`.
 * @param row Row 0 for the root, `1 + i` for `order[i]`.
 * @returns The index of the row's `tx` lane in `values`.
 */
export function displayRowBase(
  rows: Pick<IAutoMovieDisplayRows, "offsets" | "order">,
  frame: number,
  sample: number,
  row: number,
): number {
  return (
    ((frame * rows.offsets.length + sample) * (rows.order.length + 1) + row) *
    DISPLAY_ROW_LANES
  );
}
