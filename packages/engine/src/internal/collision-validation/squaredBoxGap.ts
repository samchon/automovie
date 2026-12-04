import { AXES } from "../../validation/internal/AXES";
import type { IFloatInterval } from "./IFloatInterval";
import type { ISweepCell } from "./ISweepCell";
import { down } from "./down";
import { spanAxis } from "./spanAxis";

/*
 * Accumulate an outward-rounded lower squared distance between both swept
 * boxes.
 */
export function squaredBoxGap(cell: ISweepCell): number {
  let squared: number = 0;
  for (const axis of AXES) {
    const a: IFloatInterval = spanAxis(cell.start.first, cell.end.first, axis);
    const b: IFloatInterval = spanAxis(
      cell.start.second,
      cell.end.second,
      axis,
    );
    const gap: number = Math.max(0, down(b.low - a.high), down(a.low - b.high));
    if (gap > 0) squared = Math.max(0, down(squared + down(gap * gap)));
  }
  return squared;
}
