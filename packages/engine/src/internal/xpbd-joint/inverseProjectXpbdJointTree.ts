import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareDenseSolver } from "../dense-linear-algebra/prepareDenseSolver";

/**
 * The dual basis of three directions: the rows of the inverse of the matrix
 * whose columns they are; none when they are dependent.
 */
export function inverseProjectXpbdJointTree(
  basis: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] | null {
  const solve: ((right: readonly number[]) => number[]) | null =
    prepareDenseSolver([
      [basis[0]!.x, basis[0]!.y, basis[0]!.z],
      [basis[1]!.x, basis[1]!.y, basis[1]!.z],
      [basis[2]!.x, basis[2]!.y, basis[2]!.z],
    ]);
  if (solve === null) return null;
  // Rows of B^-1 are the columns of B^-T, B^T's rows being the directions.
  return [0, 1, 2].map((i: number): IAutoMovieVector3 => {
    const column: number[] = solve([
      i === 0 ? 1 : 0,
      i === 1 ? 1 : 0,
      i === 2 ? 1 : 0,
    ]);
    return { x: column[0]!, y: column[1]!, z: column[2]! };
  });
}
