import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import type { IExactTriangleWitness } from "./IExactTriangleWitness";
import { projectTriangleGrid } from "./projectTriangleGrid";

/**
 * Resolve an uncertain triangle projection on the grid of the original points.
 *
 * Keep the squared residual as a quotient until the closest feature is
 * known. Rounding shares before measuring can move an interior point off
 * the face by more than the entire search radius.
 *
 * @reference [Eberly](https://www.geometrictools.com/Documentation/DistancePoint3Triangle3.pdf): minimum on the face or its edges
 * @reference [Shewchuk](https://www.cs.cmu.edu/~quake/robust.html): adaptive evaluation of uncertain determinants
 */
export function exactTriangleWitness(
  positions: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
  x: number,
  y: number,
  z: number,
  values: number[] = [],
  grid: bigint[] = [],
): IExactTriangleWitness {
  values[0] = x;
  values[1] = y;
  values[2] = z;
  values[9] = 1;
  for (let k: number = 0; k < 3; ++k) {
    values[3 + k] = positions[b + k]!;
    values[6 + k] = positions[c + k]!;
    values[10 + k] = positions[a + k]!;
  }
  finiteBinary64Grid(values, grid);
  for (let i: number = 0; i < 9; ++i) grid[i] = grid[i]! - grid[10 + i % 3]!;
  return projectTriangleGrid(grid);
}
