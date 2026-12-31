import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IContactPiece } from "./IContactPiece";

type Terms = readonly (readonly number[])[];
type Polynomial = readonly Terms[];

const binomial = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];

/**
 * Sign of a Bernstein coefficient after restriction to [a,b] on a clock
 * of length h. In the symmetric multilinear form of t^i choose k factors
 * from the j copies of b and the others from the n-j copies of a.
 * The common positive denominator is 12 h^n for degrees through four.
 *
 * @reference [Bernstein basis and subdivision](https://pages.mtu.edu/~shene/COURSES/cs3621/NOTES/spline/Bezier/bezier-div.html)
 */
function coefficient(p: Polynomial, j: number, a: number, b: number, h: number): number | undefined {
  const n = p.length - 1;
  const terms: number[][] = [];
  for (let i = 0; i <= n; ++i) {
    for (let k = Math.max(0, i + j - n); k <= Math.min(i, j); ++k) {
      const factor = binomial[j]![k]! * binomial[n - j]![i - k]! * (12 / binomial[n]![i]!);
      const powers = [factor];
      for (let l = 0; l < n; ++l) powers.push(l < k ? b : l < i ? a : h);
      for (const term of p[i]!) terms.push([...term, ...powers]);
    }
  }
  return AutoMovieGeometryBinary64Operations.binary64SumProductsSign(terms);
}

/**
 * Resolve the three closed inequalities on an open time interval. A
 * nonzero Bernstein row of one sign excludes an interior zero. Exactly
 * one variation proves one crossing. More than one possible change,
 * including changes of different predicates, requires subdivision.
 */
export function classifyContactPolynomial(
  piece: IContactPiece, lo: number, hi: number, distance: number, speed: number,
): "inside" | "outside" | "split" | { before: boolean; sign: (time: number) => number | undefined } | undefined {
  const { coefficients, duration, origin = piece.start } = piece;
  if (!coefficients || !duration || coefficients[0]!.length < 3) return undefined;
  const a = lo - origin;
  const b = hi - origin;
  if (AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[a], [origin], [-lo]]) !== 0 ||
      AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[b], [origin], [-hi]]) !== 0) return undefined;
  const tests: Polynomial[] = [];
  if (distance < Infinity) for (const sense of [1, -1])
    tests.push(coefficients[1]!.map((v, i) => i ? [[sense * v]] : [[sense * v], [-distance]]));
  if (speed < Infinity) {
    const square: number[][][] = Array.from({ length: 2 * coefficients[0]!.length - 3 }, () => []);
    square[0]!.push([-speed, speed, duration, duration]);
    for (const row of coefficients)
      for (let i = 1; i < row.length; ++i)
        for (let j = 1; j < row.length; ++j)
          if (row[i] && row[j]) square[i + j - 2]!.push([i * j, row[i]!, row[j]!]);
    tests.push(square);
  }
  let crossing: Polynomial | undefined;
  let before = false;
  let split = false;
  for (const p of tests) {
    let last = 0;
    let changes = 0;
    for (let j = 0; j < p.length; ++j) {
      const value = coefficient(p, j, a, b, duration);
      if (value === undefined) return undefined;
      if (value === 0) continue;
      if (last && value !== last) ++changes;
      last = value;
    }
    if (changes === 0) {
      if (last > 0) return "outside";
    } else {
      if (crossing || changes > 1) split = true;
      crossing = p;
      before = last > 0;
    }
  }
  if (split) return "split";
  if (!crossing) return "inside";
  const row = crossing;
  return { before, sign: (time) => {
    const dt = time - origin;
    return AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[dt], [origin], [-time]]) === 0
      ? coefficient(row, 0, dt, dt, duration) : undefined;
  } };
}
