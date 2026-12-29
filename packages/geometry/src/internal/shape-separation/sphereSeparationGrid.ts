import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";

/** Rotate and translate both local centres without intermediate rounding. */
export function sphereSeparationGrid(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  b: Float64Array,
  j: number,
  radiusA: number,
  radiusB: number,
  centred: boolean = false,
): ISphereSeparationGrid {
  // In grid units the rotated centre has denominator unit^3. Keep the
  // origin and offset separate until after the cross products.
  const grid: bigint[] = finiteBinary64Grid([
    1, radiusA, radiusB,
    placedA[atA]!, placedA[atA + 1]!, placedA[atA + 2]!,
    placedB[atB]!, placedB[atB + 1]!, placedB[atB + 2]!,
    ...(centred ? [] : [
      a[i]!, a[i + 1]!, a[i + 2]!,
      placedA[atA + 3]!, placedA[atA + 4]!, placedA[atA + 5]!, placedA[atA + 6]!,
      b[j]!, b[j + 1]!, b[j + 2]!,
      placedB[atB + 3]!, placedB[atB + 4]!, placedB[atB + 5]!, placedB[atB + 6]!,
    ]),
  ]);
  const unit: bigint = grid[0]!;
  const factor: bigint = centred ? 1n : unit * unit;
  grid[1] = grid[1]! * factor;
  grid[2] = grid[2]! * factor;
  const scale: number = 1 - (unit * factor).toString(2).length;
  let squared: bigint = 0n;
  for (let axis: number = 0; axis < 3; ++axis) {
    // Reuse the translation slots for the exact world centres.
    grid[3 + axis] = grid[3 + axis]! * factor + (centred ? 0n : rotated(9, axis));
    grid[6 + axis] = grid[6 + axis]! * factor + (centred ? 0n : rotated(16, axis));
    const difference: bigint = grid[6 + axis]! - grid[3 + axis]!;
    squared += difference * difference;
  }
  return { grid, radius: grid[1]! + grid[2]!, squared, scale };

  function rotated(base: number, axis: number): bigint {
    const next: number = (axis + 1) % 3;
    const last: number = (axis + 2) % 3;
    const q: number = base + 3;
    return grid[base + axis]! * factor + grid[q + 3]! * cross(axis) +
      grid[q + next]! * cross(last) - grid[q + last]! * cross(next);

    function cross(k: number): bigint {
      const u: number = (k + 1) % 3;
      const v: number = (k + 2) % 3;
      return 2n * (grid[q + u]! * grid[base + v]! - grid[q + v]! * grid[base + u]!);
    }
  }
}
