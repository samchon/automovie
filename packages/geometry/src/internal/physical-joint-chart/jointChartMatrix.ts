import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Build a unit quaternion's row-major matrix, rotating column vectors. */
export function jointChartMatrix(q: IAutoMovieQuaternion): number[][] {
  const { x, y, z, w }: IAutoMovieQuaternion = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
}
