import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * Prepare one row for the write of its articulation, four numbers a row; a bone
 * without a row (-1) writes nothing.
 */
export function prepareWriteArticulation(
  row: number,
): (rows: Float64Array, articulation: IAutoMovieQuaternion) => void {
  if (row < 0) return (): void => {};
  const at: number = 4 * row;
  return (rows: Float64Array, articulation: IAutoMovieQuaternion): void => {
    rows[at] = articulation.x;
    rows[at + 1] = articulation.y;
    rows[at + 2] = articulation.z;
    rows[at + 3] = articulation.w;
  };
}
