import type {
  AutoMovieBernsteinGrid64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

import { add as add64 } from "./engineCurveMath64/add";
import { scale as scale64 } from "./engineCurveMath64/scale";
import { sub as sub64 } from "./engineCurveMath64/sub";

/** Bound the second-derivative Taylor terms of a unit bicubic cell. */
export function boundBicubicSecondDerivatives64(
  grid: AutoMovieBernsteinGrid64,
): [number, number, number] {
  let uu: number = 0;
  let uv: number = 0;
  let vv: number = 0;
  function norm3(v: AutoMovieVector3Tuple): number {
    return hypotBinary64(v[0], v[1], v[2]);
  }
  // Bernstein differentiation gives the pure factors 3 × 2 and mixed 3 × 3.
  // Each derivative lies in the convex hull of its difference coefficients.
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 2; ++column)
      uu = Math.max(
        uu,
        6 *
          norm3(
            add64(
              sub64(
                grid[row]![column + 2]!,
                scale64(grid[row]![column + 1]!, 2),
              ),
              grid[row]![column]!,
            ),
          ),
      );
  for (let row: number = 0; row < 2; ++row)
    for (let column: number = 0; column < 4; ++column)
      vv = Math.max(
        vv,
        6 *
          norm3(
            add64(
              sub64(
                grid[row + 2]![column]!,
                scale64(grid[row + 1]![column]!, 2),
              ),
              grid[row]![column]!,
            ),
          ),
      );
  for (let row: number = 0; row < 3; ++row)
    for (let column: number = 0; column < 3; ++column)
      uv = Math.max(
        uv,
        9 *
          norm3(
            sub64(
              sub64(grid[row + 1]![column + 1]!, grid[row + 1]![column]!),
              sub64(grid[row]![column + 1]!, grid[row]![column]!),
            ),
          ),
      );
  // Detects overflow of this code's own differences, not an invalid input.
  if (uu === Infinity || uv === Infinity || vv === Infinity)
    throw new Error("overflowed tensor derivative estimate");
  // Unit-cell pure and mixed interpolation errors have these Taylor weights.
  return [uu / 8, uv / 4, vv / 8];
}
