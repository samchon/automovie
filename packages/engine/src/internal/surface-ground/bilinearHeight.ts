import type { ILatticeCellResult } from "./ILatticeCellResult";
import { mixGroundHeight } from "./mixGroundHeight";

/** The height inside a cell of its four corner heights. */
export function bilinearHeight(
  [leftNear, rightNear, leftFar, rightFar]: readonly [
    number,
    number,
    number,
    number,
  ],
  column: ILatticeCellResult,
  row: ILatticeCellResult,
): number {
  const near: number = mixGroundHeight(leftNear, rightNear, column.fraction);
  const far: number = mixGroundHeight(leftFar, rightFar, column.fraction);
  return mixGroundHeight(near, far, row.fraction);
}
