import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/**
 * Integrate the absolute quadratic derivative in Bernstein form. Its three
 * basis functions are nonnegative and have the same integral. Splitting at
 * turns tightens the bound but even a missed root cannot reduce it below
 * the integral. The constant term, however large, cancels symbolically.
 */
export function componentWay(
  coefficients: Float64Array,
  offset: number,
  from: number,
  to: number,
): number {
  const b: number = coefficients[offset + 1]!;
  const c: number = coefficients[offset + 2]!;
  const d: number = coefficients[offset + 3]!;
  if (from >= to || (b === 0 && c === 0 && d === 0)) return 0;
  if (c === 0 && d === 0) return upper(Math.abs(b) * (to - from));
  const cuts = AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, offset, from, to);
  // Between two turns a derivative can dip without changing sign.
  // At its extremum the adjacent Bernstein controls equal that extremum.
  if (d !== 0) {
    const extremum: number = -c / (3 * d);
    if (extremum > from && extremum < to)
      cuts.splice(cuts.length && cuts[0]! < extremum ? 1 : 0, 0, extremum);
  }
  let result: number = 0;
  let left: number = from;
  let slope: number = b + left * (2 * c + left * (3 * d));
  for (let i: number = 0; i <= cuts.length; ++i) {
    const right: number = cuts[i] ?? to;
    const mid: number = b + c * (left + right) + 3 * d * left * right;
    const next: number = b + right * (2 * c + right * (3 * d));
    const scale: number = Math.abs(b) + right * (2 * Math.abs(c) + right * (3 * Math.abs(d)));
    const average: number = (Math.abs(slope) + Math.abs(mid) + Math.abs(next)) / 3;
    result += (right - left) * (average + 16 * (Number.EPSILON * scale + Number.MIN_VALUE));
    left = right;
    slope = next;
  }
  return upper(result);
}

function upper(value: number): number {
  return value >= 0
    ? value + 16 * (Number.EPSILON * value + Number.MIN_VALUE)
    : Infinity;
}
