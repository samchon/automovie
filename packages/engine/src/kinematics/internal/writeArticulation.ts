import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * Write one articulation at its row, four numbers a row; a bone without a row
 * (-1) writes nothing.
 */
export function writeArticulation(
  rows: Float64Array,
  row: number,
  articulation: IAutoMovieQuaternion,
): void {
  if (row < 0) return;
  rows[4 * row] = articulation.x;
  rows[4 * row + 1] = articulation.y;
  rows[4 * row + 2] = articulation.z;
  rows[4 * row + 3] = articulation.w;
}
