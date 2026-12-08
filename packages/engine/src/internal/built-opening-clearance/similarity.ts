import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../vectors/vector3/dot";
import { AXIS_TOLERANCE } from "./AXIS_TOLERANCE";

/*
 * Whether a column-major matrix's linear part is a rotation times one uniform
 * scale, to the relative axis tolerance.
 */
export function similarity(matrix: readonly number[]): boolean {
  const columns: IAutoMovieVector3[] = [0, 4, 8].map(
    (offset: number): IAutoMovieVector3 => ({
      x: matrix[offset]!,
      y: matrix[offset + 1]!,
      z: matrix[offset + 2]!,
    }),
  );
  const scale: number = dot(columns[0]!, columns[0]!);
  const slack: number = AXIS_TOLERANCE * scale;
  return [
    [0, 1],
    [0, 2],
    [1, 2],
  ].every(
    ([first, second]: number[]): boolean =>
      Math.abs(dot(columns[first]!, columns[second]!)) <=
        slack &&
      Math.abs(
        dot(columns[second]!, columns[second]!) - scale,
      ) <= slack,
  );
}
