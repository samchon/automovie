import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";

/**
 * Prove the length of a cubic quaternion over a piece, or return a fraction
 * of its span where it is shorter. A lower bound alone is never a witness.
 *
 * A component clear of the threshold suffices. Otherwise bound the degree-six
 * squared length minus the squared threshold in the Bernstein basis. All grid
 * factors and denominators below are positive and common to all seven signs.
 */
export function boundAttitude(
  coefficients: Float64Array,
  base: number,
  seconds: number,
  threshold: number,
): "safe" | "undecided" | number {
  if (seconds <= 0 || seconds === Infinity) return "undecided";
  for (let at = base + 12; at >= base; at -= 4) {
    if (Math.abs(coefficients[at]!) < threshold) continue;
    if (
      coefficients[at +
      1] === 0 &&
      coefficients[at +
      2] === 0 &&
      coefficients[at +
      3] === 0
    )
      return "safe";
    const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(coefficients, at, seconds);
    if (min >= threshold || max <= -threshold) return "safe";
  }

  // Each source number is an integer divided by g. On [0,1], scale
  // the four powers by g^4 and the four cubic Bernstein controls by 3.
  const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    1,
    seconds,
    threshold,
    ...coefficients.subarray(base, base + 16),
  ]);
  const g = grid[0]!;
  const t = grid[1]!;
  const limit = 3n * grid[2]! * g * g * g;
  const squares = SIX.map((weight) => -weight * limit * limit);
  for (let at = 3; at < grid.length; at += 4) {
    const a = grid[at]! * g * g * g;
    const b = grid[at + 1]! * t * g * g;
    const c = grid[at + 2]! * t * t * g;
    const d = grid[at + 3]! * t * t * t;
    // Multiply each control by binomial(3,i) for the product convolution.
    const row = [
      3n * a,
      3n * (3n * a + b),
      3n * (3n * a + 2n * b + c),
      3n * (a + b + c + d),
    ];
    for (let i = 0; i <= 3; ++i)
      for (let j = i; j <= 3; ++j)
        squares[i +
          j] =
          squares[i +
          j]! + row[i]! * row[j]! * (i === j ? 1n : 2n);
  }
  // 60 is the least common multiple of the degree-six binomial coefficients.
  return decide(
    squares.map((value, i) => value * (60n / SIX[i]!)),
    0,
    1,
    0,
  );
}

const SIX = [1n, 6n, 15n, 20n, 15n, 6n, 1n] as const;

/** Keep the former twelve bisections. Each child has a common extra factor of 64. */
function decide(
  row: bigint[],
  start: number,
  end: number,
  depth: number,
): "safe" | "undecided" | number {
  if (row[0]! < 0n) return start;
  if (row[6]! < 0n) return end;
  if (row.every((value) => value >= 0n)) return "safe";
  if (depth === 12) return "undecided";
  const left: bigint[] = [];
  const right: bigint[] = [];
  for (let n = 6; n >= 0; --n) {
    left.push(row[0]! << BigInt(n));
    right[n] = row[n]! << BigInt(n);
    for (let i = 0; i < n; ++i) row[i] = row[i]! + row[i + 1]!;
  }
  const middle = (start + end) / 2;
  if (right[0]! < 0n) return middle;
  const first = decide(left, start, middle, depth + 1);
  if (typeof first === "number") return first;
  const last = decide(right, middle, end, depth + 1);
  return last === "safe" ? first : last;
}
