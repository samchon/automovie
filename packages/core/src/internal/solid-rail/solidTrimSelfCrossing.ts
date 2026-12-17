import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";

/**
 * Find a closed polygon's first sample whose edge crosses a later one.
 *
 * Only non-adjacent edges count; -1 when the polygon is simple.
 */
export function solidTrimSelfCrossing(
  points: readonly [number, number][],
): number {
  const n: number = points.length;
  for (let i: number = 0; i < n; i++)
    for (let j: number = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a: [number, number] = points[i]!;
      const b: [number, number] = points[(i + 1) % n]!;
      const c: [number, number] = points[j]!;
      const d: [number, number] = points[(j + 1) % n]!;
      if (
        AutoMovieCoreMath.orient2d(a, b, c) *
          AutoMovieCoreMath.orient2d(a, b, d) <
          0 &&
        AutoMovieCoreMath.orient2d(c, d, a) *
          AutoMovieCoreMath.orient2d(c, d, b) <
          0
      )
        return i;
    }
  return -1;
}
