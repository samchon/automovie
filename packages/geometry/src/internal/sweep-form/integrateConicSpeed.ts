import type { IAutoMovieVector2 } from "@automovie/interface";

import { GAUSS_LEGENDRE_8 } from "../numeric-integration/GAUSS_LEGENDRE_8";
import { roundingBound } from "../scalar-arithmetic/roundingBound";

/** Bernstein ellipses on which the speed of a part is tried, the widest first. */
const ELLIPSES: readonly number[] = [16, 8, 4, 2];

/** Half units by which rounding moves the length of a part. No part is halved for less. */
const OPERATIONS: number = 128;

/**
 * Length of a rational quadratic from `p0` to `p2` with the weight of `p1`.
 *
 * With `D` for the denominator, the derivative is twice the quadratic of the controls
 * `w (p1 - p0)`, `(p2 - p0) / 2` and `w (p2 - p1)`, divided by the square of `D`.
 * Eight Gauss-Legendre nodes measure a part whose bound fits half of the error left. Any
 * other part is halved. Both halves of the curve run from their outer end, so a large
 * weight, which crowds the curve against its ends, still finds parameters there.
 *
 * Returns Infinity where a control difference overflows.
 *
 * @param within Most error of the length apart from rounding.
 */
export function integrateConicSpeed(
  p0: IAutoMovieVector2,
  p1: IAutoMovieVector2,
  p2: IAutoMovieVector2,
  weight: number,
  within: number,
): number {
  const first: readonly [number, number] = [p1.x - p0.x, p1.y - p0.y];
  const across: readonly [number, number] = [p2.x - p0.x, p2.y - p0.y];
  const last: readonly [number, number] = [p2.x - p1.x, p2.y - p1.y];
  const largest: number = Math.max(...[...first, ...across, ...last].map(Math.abs));
  if (largest === 0 || largest === Infinity) return largest;
  // The curve is the same for weights of any common scale, so the largest becomes one.
  const unit: number = Math.max(1, weight);
  const side: number = weight / unit;
  const end: number = 1 / unit;
  const scaled = (
    [x, y]: readonly [number, number],
    share: number,
  ): readonly [number, number] => [(x / largest) * share, (y / largest) * share];
  const chord: readonly [number, number] = scaled(across, end / 2);
  const legs = [scaled(first, side), scaled(last, side)] as const;
  let left: number = within / largest;
  let length: number = 0;
  for (const [a, c] of [legs, [legs[1], legs[0]] as const]) {
    const parts: [low: number, high: number][] = [[0, 0.5]];
    while (parts.length !== 0) {
      const [low, high]: [number, number] = parts.pop()!;
      const part: IPart = readPart(a, chord, c, end, side, low, high);
      // The control differences reach one, so a part below half a unit of that is their rounding.
      const target: number = Math.max(
        left / 2,
        roundingBound(OPERATIONS, part.most),
        roundingBound(1, 1),
      );
      const middle: number = (low + high) / 2;
      const error: number = boundRule(part);
      if (error > target && low < middle && middle < high) {
        parts.push([middle, high], [low, middle]);
        continue;
      }
      length += measurePart(part);
      left = Math.max(0, left - error);
    }
  }
  return length * largest;
}

/**
 * The speed of a part, whose parameter z runs from -1 to 1.
 *
 * It is `width * end` times the length of `n0 + n1 z + n2 z²` over the square of
 * `d0 + d1 z + d2 z²`. The integral over z gives the length of the part.
 */
interface IPart {
  readonly width: number;
  /** What the common scale of the weights leaves of the speed. */
  readonly end: number;
  readonly n: readonly (readonly [number, number])[];
  readonly d: readonly [number, number, number];
  /** A length that the part does not exceed. */
  readonly most: number;
}

function readPart(
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
  end: number,
  side: number,
  low: number,
  high: number,
): IPart {
  /** Weights of the three controls in the polar form at two parameters. */
  const polar = (s: number, t: number): readonly [number, number, number] => [
    (1 - s) * (1 - t),
    s * (1 - t) + t * (1 - s),
    s * t,
  ];
  const corners = [polar(low, low), polar(low, high), polar(high, high)];
  const read = (p: number, q: number, r: number): [number, number, number] =>
    corners.map(([i, j, k]) => i * p + j * q + k * r) as [number, number, number];
  const [x, y, d] = [
    read(a[0], b[0], c[0]),
    read(a[1], b[1], c[1]),
    read(end, side, end),
  ];
  /** Controls on the part as coefficients of 1, z and z². */
  const powers = ([p, q, r]: readonly [number, number, number]): [number, number, number] =>
    [(p + 2 * q + r) / 4, (r - p) / 2, (p - 2 * q + r) / 4];
  const [xs, ys] = [powers(x), powers(y)];
  const width: number = high - low;
  const least: number = Math.min(...d);
  const farthest: number = Math.max(...x.map((_, i) => lengthOf([x[i]!, y[i]!])));
  return {
    width,
    end,
    n: xs.map((_, i): readonly [number, number] => [xs[i]!, ys[i]!]),
    d: powers(d),
    most: 2 * width * (end / least) * (farthest / least),
  };
}

/**
 * Bound the error of eight nodes on a part.
 *
 * Suppose that on the Bernstein ellipse of parameter r the square of the numerator stays
 * within 0.98 of its middle value and the denominator within a quarter of its own. The speed
 * is then analytic there and at most `sqrt(1.98) (4 / 3)²`, less than 2.51, times its middle
 * value. Its Chebyshev coefficient of degree k is at most twice that over r^k. The rule is
 * exact through degree 15 and by symmetry for odd degrees, and misses any other polynomial of
 * this basis by less than 2.01. For r of 2 or more the sum stays below 14 r^-16 times the
 * middle value.
 */
function boundRule({ width, end, n: [n0, n1, n2], d: [d0, d1, d2], most }: IPart): number {
  const dot = (p: readonly [number, number], q: readonly [number, number]): number =>
    p[0] * q[0] + p[1] * q[1];
  const middle: number = dot(n0!, n0!);
  const [first, second, third, fourth]: readonly number[] = [
    2 * Math.abs(dot(n0!, n1!)),
    Math.abs(dot(n1!, n1!) + 2 * dot(n0!, n2!)),
    2 * Math.abs(dot(n1!, n2!)),
    dot(n2!, n2!),
  ];
  for (const r of ELLIPSES) {
    const reach: number = (r + 1 / r) / 2;
    const change: number =
      reach * (first! + reach * (second! + reach * (third! + reach * fourth!)));
    if (
      change < 0.98 * middle &&
      reach * (Math.abs(d1) + reach * Math.abs(d2)) <= d0 / 4
    ) {
      const fade: number = 1 / (r * r * r * r);
      const speed: number = width * (end / d0) * (lengthOf(n0!) / d0);
      return Math.min(most, 14 * fade * fade * fade * fade * speed);
    }
  }
  // Neither the part nor the rule exceeds this length.
  return most;
}

function measurePart({ width, end, n: [n0, n1, n2], d: [d0, d1, d2] }: IPart): number {
  return GAUSS_LEGENDRE_8.nodes.reduce((sum: number, z: number, i: number): number => {
    const d: number = d0 + z * (d1 + z * d2);
    const speed: number = lengthOf([
      n0![0] + z * (n1![0] + z * n2![0]),
      n0![1] + z * (n1![1] + z * n2![1]),
    ]);
    return sum + GAUSS_LEGENDRE_8.weights[i]! * width * (end / d) * (speed / d);
  }, 0);
}

function lengthOf([x, y]: readonly [number, number]): number {
  return Math.sqrt(x * x + y * y);
}
