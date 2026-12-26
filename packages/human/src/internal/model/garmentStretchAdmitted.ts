import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * For each material direction d, |draw d|² <= (1 + stretch)² |flat d|².
 * Test the two diagonal entries and determinant of the difference of Gram
 * matrices on the common dyadic grid. Reject collapsed draw triangles.
 */
export function garmentStretchAdmitted(
  topology: IAutoMovieGarmentTopology,
  draw: Float32Array,
  stretch: number,
): boolean {
  if (stretch < 0) return false;
  // Detects float32 conversion overflow in draw positions.
  for (let i: number = 0; i < draw.length; ++i)
    if (Math.abs(draw[i]!) === Infinity) return false;
  for (let i: number = 0; i < topology.indices.length; i += 3) {
    const values: number[] = [1, stretch];
    for (let j: number = 0; j < 3; ++j) {
      const k: number = topology.indices[i + j]!;
      values.push(
        topology.flat[k]!.x,
        topology.flat[k]!.y,
        draw[3 * k]!,
        draw[3 * k + 1]!,
        draw[3 * k + 2]!,
      );
    }
    const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
      values,
    );
    const scale: bigint = grid[0]! * grid[0]!;
    const extended: bigint = grid[0]! + grid[1]!;
    const limit: bigint = extended * extended;
    function gram(first: number, last: number, a: number, b: number): bigint {
      let sum: bigint = 0n;
      for (let j: number = first; j < last; ++j)
        sum += (grid[a + j]! - grid[j]!) * (grid[b + j]! - grid[j]!);
      return sum;
    }
    const xx: bigint = gram(4, 7, 5, 5);
    const xy: bigint = gram(4, 7, 5, 10);
    const yy: bigint = gram(4, 7, 10, 10);
    if (xx * yy <= xy * xy) return false;
    const a: bigint = limit * gram(2, 4, 5, 5) - scale * xx;
    const b: bigint = limit * gram(2, 4, 5, 10) - scale * xy;
    const c: bigint = limit * gram(2, 4, 10, 10) - scale * yy;
    if (a < 0n || c < 0n || a * c < b * b) return false;
  }
  return true;
}
