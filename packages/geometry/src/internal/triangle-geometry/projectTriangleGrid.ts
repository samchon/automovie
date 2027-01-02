import type { IExactTriangleWitness } from "./IExactTriangleWitness";
import { projectTriangleProducts } from "./projectTriangleProducts";

/** Project the query and two edges relative to corner A, all in common grid units. */
export function projectTriangleGrid(grid: readonly bigint[]): IExactTriangleWitness {
  const pp: bigint = dot(0, 0);
  const pu: bigint = dot(0, 3);
  const pv: bigint = dot(0, 6);
  const uu: bigint = dot(3, 3);
  const uv: bigint = dot(3, 6);
  const vv: bigint = dot(6, 6);
  return projectTriangleProducts(pp, pu, pv, uu, uv, vv, grid);

  function dot(i: number, j: number): bigint {
    return grid[i]! * grid[j]! +
      grid[i +
      1]! * grid[j +
      1]! +
      grid[i +
      2]! * grid[j +
      2]!;
  }
}
