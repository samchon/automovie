import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Write four quaternion components per row. A row of -1 discards the write. */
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
