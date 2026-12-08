import type { IAutoMovieVector3 } from "@automovie/interface";

import { determinantOfRows } from "../matrix/matrix3";

/*
 * The solution of a 3 x 3 system by Cramer's rule; none when singular.
 */
export function solve3(
  m: readonly (readonly number[])[],
  r: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const d: number = determinantOfRows(m);
  if (d === 0) return undefined;
  const v: number[] = [r.x, r.y, r.z];
  function replaced(k: number): number[][] {
    return m.map((row: readonly number[], i: number): number[] =>
      row.map((value: number, j: number): number => (j === k ? v[i]! : value)),
    );
  }
  return {
    x: determinantOfRows(replaced(0)) / d,
    y: determinantOfRows(replaced(1)) / d,
    z: determinantOfRows(replaced(2)) / d,
  };
}
