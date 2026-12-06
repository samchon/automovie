import type { IAutoMovieVector3 } from "@automovie/interface";
import { transformDirection } from "../matrix/matrix4/transformDirection";

/*
 * Apply a column-major matrix to a point.
 */
export function applyMatrix(
  matrix: readonly number[],
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const moved: IAutoMovieVector3 = transformDirection(
    matrix,
    point,
  );
  return {
    x: moved.x + matrix[12]!,
    y: moved.y + matrix[13]!,
    z: moved.z + matrix[14]!,
  };
}
