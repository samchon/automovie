import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Bound both directions of the 1/5000 metre chord error continuously.
 * On each interval the difference from the linear chord is a cubic. Bound
 * its norm by its four Bernstein coefficients. Evaluate their blossoms on a
 * common integer grid so an endpoint just beyond the limit cannot round in.
 */
export function admitHumanSketchSpan(
  control: readonly IAutoMovieVector2[],
  points: readonly IAutoMovieVector2[],
  parameters: readonly number[],
): boolean {
  const values: number[] = [1, ...parameters];
  for (const p of control) values.push(p.x, p.y);
  for (const p of points) values.push(p.x, p.y);
  if (control.length !== 4 || parameters.length !== points.length ||
      parameters[0] !== 0 || parameters.at(-1) !== 1 || !values.every(Number.isFinite)) return false;
  const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(values);
  const one: bigint = grid[0]!;
  const start: number = parameters.length + 1;
  const cube: bigint = one ** 3n;
  const limit: bigint = (3n * cube * one) ** 2n;
  for (let i: number = 0; i + 1 < points.length; ++i) {
    const a: bigint = grid[i + 1]!;
    const b: bigint = grid[i + 2]!;
    if (a >= b) return false;
    for (let k: number = 0; k <= 3; ++k) {
      let square: bigint = 0n;
      for (let axis: number = 0; axis < 2; ++axis) {
        const at: number = start + axis;
        const row: bigint[] = [grid[at]!, grid[at + 2]!, grid[at + 4]!, grid[at + 6]!];
        for (let level: number = 0; level < 3; ++level) {
          const t: bigint = level < k ? b : a;
          for (let j: number = 0; j < 3 - level; ++j)
            row[j] = (one - t) * row[j]! + t * row[j + 1]!;
        }
        const p: number = at + 8 + 2 * i;
        // A single chord also admits the monotone smoothstep parameter.
        // It traverses the same segment and has zero endpoint speeds.
        const weight: number = points.length === 2 ? (k < 2 ? 0 : 3) : k;
        const line: bigint = BigInt(3 - weight) * grid[p]! + BigInt(weight) * grid[p + 2]!;
        square += (3n * row[0]! - cube * line) ** 2n;
      }
      if (square * 5000n ** 2n > limit) return false;
    }
  }
  return true;
}
