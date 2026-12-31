import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { mirrorClipTurn } from "./mirrorClipTurn";

type Turn = IAutoMovieQuaternion;
type Row = readonly Turn[];

interface ICurve {
  readonly row: Row;
  readonly error: number;
}

const scale = (q: Turn, k: number): Turn => ({ x: q.x * k, y: q.y * k, z: q.z * k, w: q.w * k });
const add = (p: Turn, q: Turn): Turn => ({ x: p.x + q.x, y: p.y + q.y, z: p.z + q.z, w: p.w + q.w });
const conjugate = (q: Turn): Turn => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const norm = (q: Turn) => AutoMovieGeometryMath.hypot(q.x, q.y, q.z, q.w);
const up = (x: number) => x >= Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(x, true);
const down = (x: number) => x <= -Number.MAX_VALUE ? -Infinity : AutoMovieGeometryMath.adjacentFloat64(x, false);

// gamma(n) bounds n rounded operations on an absolute sum. Use a full
// spacing per operation and include a subnormal step for each component.
// Higham, Accuracy and Stability of Numerical Algorithms, section 3.1.
function rounding(size: number, steps: number): number {
  const relative = steps * Number.EPSILON;
  return up(up(size * up(relative / (1 - relative))) + 4 * steps * Number.MIN_VALUE);
}

// A four-term Hamilton component has four products and three additions.
// Its absolute sum is at most |a| |b| by Cauchy-Schwarz. The four
// components cost a factor of two in Euclidean length. A Bernstein
// control then weights and accumulates at most min(m+1,n+1) products.
function productError(a: Row, b: Row, left = hull(a), right = hull(b)): number {
  return rounding(2 * up(left * right), 7 + 2 + Math.min(a.length, b.length));
}

// Each blossom level forms 1-t, two products and a sum. The parameter
// is a quotient of two differences. Its error multiplies the distance
// between controls, at most twice their maximum magnitude.
const restrictionError = (size: number, degree: number) => rounding(size, degree * (4 + 2 * 3));
const hull = (row: Row) => row.reduce((high, q) => Math.max(high, norm(q)), 0);

/** Restrict the raw controls before normalizing. A radial change can hide an entire turn. */
function restrict(row: Row, low: number, high: number): Row {
  if (low === 0 && high === 1) return row;
  // Each blossom uses high first, then low. Retain the common high
  // prefix for the next output without changing any rounding path.
  const mix = (p: Turn, q: Turn, t: number) => add(scale(p, 1 - t), scale(q, t));
  const result: Turn[] = [];
  let prefix = row;
  while (prefix.length > 1) {
    let work = prefix;
    while (work.length > 1) {
      const level: Turn[] = [];
      for (let k = 1; k < work.length; ++k) level.push(mix(work[k - 1]!, work[k]!, low));
      work = level;
    }
    result.push(work[0]!);
    const next: Turn[] = [];
    for (let k = 1; k < prefix.length; ++k) next.push(mix(prefix[k - 1]!, prefix[k]!, high));
    prefix = next;
  }
  result.push(prefix[0]!);
  return result;
}

// Products pair at most two cubics. Degree elevation uses the same rows.
const binomial = [
  [1], [1, 1], [1, 2, 1], [1, 3, 3, 1],
  [1, 4, 6, 4, 1], [1, 5, 10, 10, 5, 1], [1, 6, 15, 20, 15, 6, 1],
];

/** The product B_i^m B_j^n is a positive multiple of B_(i+j)^(m+n). */
function multiply(a: Row, b: Row): Row {
  const left = binomial[a.length - 1]!;
  const right = binomial[b.length - 1]!;
  const total = binomial[a.length + b.length - 2]!;
  const result: Turn[] = total.map(() => ({ x: 0, y: 0, z: 0, w: 0 }));
  for (let i = 0; i < a.length; ++i)
    for (let j = 0; j < b.length; ++j) {
      const weight = left[i]! * right[j]! / total[i + j]!;
      result[i + j] = add(result[i + j]!, scale(AutoMovieGeometryQuaternion.multiply(a[i]!, b[j]!), weight));
    }
  return result;
}

/** Keep degree at most three along a hierarchy. Bound the discarded polynomial
 * by the differences of controls after elevating the Hermite cubic. */
function compose(a: ICurve, b: ICurve): ICurve {
  let row = multiply(a.row, b.row);
  const left = hull(a.row);
  const right = hull(b.row);
  let error = up(up(up(a.error * up(right + b.error)) + up(left * b.error)) +
    productError(a.row, b.row, left, right));
  const n = row.length - 1;
  if (n > 3) {
    const edge = (p: Turn, q: Turn) => add(scale(p, 1 - n / 3), scale(q, n / 3));
    const cubic = [row[0]!, edge(row[0]!, row[1]!), edge(row[n]!, row[n - 1]!), row[n]!];
    const ones = Array.from({ length: n - 2 }, () => AutoMovieGeometryQuaternion.identity());
    const elevated = multiply(cubic, ones);
    // Measure the actual rounded cubic. Only its elevation and the
    // subtraction used to measure the residual need an allowance.
    const miss = hull(row.map((q, i) => add(q, scale(elevated[i]!, -1))));
    error = up(up(error + productError(cubic, ones)) + up(miss + rounding(miss, 1 + 3)));
    row = cubic;
  }
  return { row, error };
}

function local(track: IAutoMovieTrack, start: number, end: number): ICurve | undefined {
  const { times, values, interpolation } = track;
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const i = (lo + hi) >>> 1;
    if (times[i]! <= start) lo = i + 1;
    else hi = i;
  }
  if (!lo || lo === times.length || interpolation === "step") return undefined;
  const h = times[lo]! - times[lo - 1]!;
  const low = (start - times[lo - 1]!) / h;
  const high = (end - times[lo - 1]!) / h;
  const at = (i: number): Turn => ({ x: values[i]!, y: values[i + 1]!, z: values[i + 2]!, w: values[i + 3]! });
  if (interpolation === "cubicspline") {
    const i = 12 * lo - 8;
    const a = at(i);
    const b = at(i + 12);
    const raw = [a, add(a, scale(at(i + 4), h / 3)), add(b, scale(at(i + 8), -h / 3)), b];
    const size = Math.max(norm(a) + norm(raw[1]!), norm(b) + norm(raw[2]!), hull(raw));
    // Each tangent control uses a span difference, division, product
    // and addition. Retain absolute sizes through cancellation.
    const control = up(size + Math.max(norm(a), norm(b)));
    return { row: restrict(raw, low, high), error: up(rounding(control, 4) + restrictionError(control, 3)) };
  }
  const a = at(4 * lo - 4);
  const q = at(4 * lo);
  const dot = AutoMovieGeometryQuaternion.dot(a, q);
  const b = dot < 0 ? scale(q, -1) : q;
  if (Math.abs(dot) > 0.9995) return { row: restrict([a, b], low, high), error: restrictionError(hull([a, b]), 1) };
  // The sine denominator cancels. A Hermite cubic misses each sine
  // weight by at most the fourth derivative times the fourth power
  // of the width divided by 384.
  const angle = AutoMovieGeometryMath.acos(Math.abs(dot));
  const span = (high - low) * angle;
  const value = (t: number) => add(scale(a, AutoMovieGeometryMath.sin((1 - t) * angle)), scale(b, AutoMovieGeometryMath.sin(t * angle)));
  const slope = (t: number) => add(scale(a, -AutoMovieGeometryMath.cos((1 - t) * angle)), scale(b, AutoMovieGeometryMath.cos(t * angle)));
  const p = value(low);
  const r = value(high);
  return {
    row: [p, add(p, scale(slope(low), span / 3)), add(r, scale(slope(high), -span / 3)), r],
    error: up(up((norm(a) + norm(b)) * span * span * span * span / 384) +
      restrictionError(norm(a) + norm(b), 3)),
  };
}

/**
 * Carry each local change from the start of the interval in its parent's
 * starting axes. The constant post-rotation from a reflection cancels.
 * Normalization of each factor commutes with composing the raw curves.
 */
export function boundClipTurns(
  path: readonly IClipLink[], axes: Turn, frame: IClipFrame, end: number, start: Turn,
  cache: { play?: ReturnType<typeof playback> } = {},
) {
  let source: ICurve = { row: [start], error: 0 };
  for (const { parent, rotation } of path) {
    if (!rotation) continue;
    const curve = local(rotation, frame.time, end);
    if (!curve) continue;
    const above = parent < 0 ? axes : AutoMovieGeometryQuaternion.multiply(axes, quaternionAt(frame.turns, 4 * parent));
    const mirror = parent < 0 ? 1 : frame.mirrors[parent]!;
    const row = curve.row.map((q) => AutoMovieGeometryQuaternion.multiply(above, mirrorClipTurn(q, mirror)));
    const back = conjugate(AutoMovieGeometryQuaternion.normalize(row[0]!));
    // The normalizing scalar is common to all controls. A perturbation
    // e of the initial vector changes its direction by at most 2e/|v|.
    const size = hull(row);
    const anchor = norm(row[0]!);
    const localError = up(curve.error + productError([above], curve.row));
    if (anchor <= localError || size === Infinity) return () => undefined;
    const direction = up(up(2 * localError / anchor) + rounding(1, 3 + 1));
    const error = up(up(localError + up(size * direction)) + productError(row, [back]));
    source = compose({ row: row.map((q) => AutoMovieGeometryQuaternion.multiply(q, back)), error }, source);
  }
  if (norm(source.row[0]!) <= source.error || norm(source.row.at(-1)!) <= source.error) return () => undefined;
  const size = hull(source.row);
  return (a: Turn, b: Turn, left: IAutoMovieVector3, right: IAutoMovieVector3,
    span: number, low: number, high: number, radians: number): boolean | undefined => {
    // A candidate is tested on successive source intervals. A changed
    // neighbour gives a fresh velocity and invalidates the candidate.
    const last = cache.play;
    if (!last || last.a !== a || last.b !== b || last.left !== left || last.right !== right || last.span !== span)
      cache.play = playback(a, b, left, right, span);
    return fitsClipTurn(source, size, cache.play!, low, high, radians);
  };
}

function playback(a: Turn, b: Turn, left: IAutoMovieVector3, right: IAutoMovieVector3, span: number) {
  const end = AutoMovieGeometryQuaternion.dot(a, b) < 0 ? scale(b, -1) : b;
  const control = (q: Turn, rate: IAutoMovieVector3, factor: number) =>
    add(q, scale(AutoMovieGeometryQuaternion.multiply({ ...rate, w: 0 }, q), factor));
  const raw = [a, control(a, left, span / 6), control(end, right, -span / 6), end];
  const size = hull(raw);
  // Two endpoints bound the absolute sum in each tangent control.
  const playError = up(rounding(2 * (1 + size), 7 + 3) + restrictionError(size, 3));
  return { a, b, left, right, span, raw, size, playError };
}

/**
 * A single convex cone about either real axis encloses the relative
 * quaternion. Its angular error is 2 atan(|imaginary| / |real|).
 *
 * @reference [Bézier convex hull and subdivision](https://sferrazza.cc/download/icra2017_appendix.pdf)
 */
function fitsClipTurn(
  source: ICurve, size: number, candidate: ReturnType<typeof playback>, low: number, high: number, radians: number,
): boolean {
  const { raw, playError } = candidate;
  const play = restrict(raw, low, high);
  const played = play === raw ? candidate.size : hull(play);
  const error = up(up(up(source.error * up(played + playError)) +
    up(size * playError)) + productError(play, source.row, played, size));
  if (error === Infinity) return false;
  const product = multiply(play.map(conjugate), source.row);
  const sign = Math.sign(product[0]!.w);
  return product.every(({ x, y, z, w }) => {
    const real = down(sign * w - error);
    const imaginary = AutoMovieGeometryMath.hypot(x, y, z);
    return real > 0 && up(up(imaginary + rounding(imaginary, 3)) + error) <= down(real * radians / 2);
  });
}
