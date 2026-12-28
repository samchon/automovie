import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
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
const norm = (q: Turn) => Math.sqrt(Q.dot(q, q));
const hull = (row: Row) => row.reduce((high, q) => Math.max(high, norm(q)), 0);

/** Restrict the raw controls before normalizing. A radial change can hide an entire turn. */
function restrict(row: Row, low: number, high: number): Row {
  if (low === 0 && high === 1) return row;
  const blossom = (j: number) => {
    let work = row;
    for (let i = 0; work.length > 1; ++i) {
      const t = i < j ? high : low;
      work = work.slice(1).map((v, index) => add(scale(work[index]!, 1 - t), scale(v, t)));
    }
    return work[0]!;
  };
  return row.map((_, i) => blossom(i));
}

function binomial(n: number): number[] {
  const row = [1];
  for (let i = 1; i <= n; ++i) row.push(row[i - 1]! * (n + 1 - i) / i);
  return row;
}

/** The product B_i^m B_j^n is a positive multiple of B_(i+j)^(m+n). */
function multiply(a: Row, b: Row): Row {
  const left = binomial(a.length - 1);
  const right = binomial(b.length - 1);
  const total = binomial(a.length + b.length - 2);
  const result: Turn[] = total.map(() => ({ x: 0, y: 0, z: 0, w: 0 }));
  for (let i = 0; i < a.length; ++i)
    for (let j = 0; j < b.length; ++j) {
      const weight = left[i]! * right[j]! / total[i + j]!;
      result[i + j] = add(result[i + j]!, scale(Q.multiply(a[i]!, b[j]!), weight));
    }
  return result;
}

/** Keep degree at most three along a hierarchy. Bound the discarded polynomial
 * by the differences of controls after elevating the Hermite cubic. */
function compose(a: ICurve, b: ICurve): ICurve {
  let row = multiply(a.row, b.row);
  let error = a.error * (hull(b.row) + b.error) + hull(a.row) * b.error;
  const n = row.length - 1;
  if (n > 3) {
    const edge = (p: Turn, q: Turn) => add(scale(p, 1 - n / 3), scale(q, n / 3));
    const cubic = [row[0]!, edge(row[0]!, row[1]!), edge(row[n]!, row[n - 1]!), row[n]!];
    const elevated = multiply(cubic, Array.from({ length: n - 2 }, () => Q.identity()));
    error += hull(row.map((q, i) => add(q, scale(elevated[i]!, -1))));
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
    return { row: restrict(raw, low, high), error: 64 * Number.EPSILON * hull(raw) };
  }
  const a = at(4 * lo - 4);
  const q = at(4 * lo);
  const dot = Q.dot(a, q);
  const b = dot < 0 ? scale(q, -1) : q;
  if (Math.abs(dot) > 0.9995) return { row: restrict([a, b], low, high), error: 0 };
  // The sine denominator cancels. A Hermite cubic misses each sine
  // weight by at most the fourth derivative times the fourth power
  // of the width divided by 384.
  const angle = M.acos(Math.abs(dot));
  const span = (high - low) * angle;
  const value = (t: number) => add(scale(a, M.sin((1 - t) * angle)), scale(b, M.sin(t * angle)));
  const slope = (t: number) => add(scale(a, -M.cos((1 - t) * angle)), scale(b, M.cos(t * angle)));
  const p = value(low);
  const r = value(high);
  return {
    row: [p, add(p, scale(slope(low), span / 3)), add(r, scale(slope(high), -span / 3)), r],
    error: (norm(a) + norm(b)) * span ** 4 / 384,
  };
}

/**
 * Carry each local change from the start of the interval in its parent's
 * starting axes. The constant post-rotation from a reflection cancels.
 * Normalization of each factor commutes with composing the raw curves.
 */
export function boundClipTurns(
  path: readonly IClipLink[], axes: Turn, frame: IClipFrame, end: number, start: Turn,
) {
  let source: ICurve = { row: [start], error: 0 };
  for (const { parent, rotation } of path) {
    if (!rotation) continue;
    const curve = local(rotation, frame.time, end);
    if (!curve) continue;
    const above = parent < 0 ? axes : Q.multiply(axes, quaternionAt(frame.turns, 4 * parent));
    const mirror = parent < 0 ? 1 : frame.mirrors[parent]!;
    const row = curve.row.map((q) => Q.multiply(above, mirrorClipTurn(q, mirror)));
    const back = conjugate(Q.normalize(row[0]!));
    source = compose({ row: row.map((q) => Q.multiply(q, back)), error: curve.error }, source);
  }
  return (a: Turn, b: Turn, left: IAutoMovieVector3, right: IAutoMovieVector3,
    span: number, low: number, high: number, radians: number): boolean | undefined => {
    // At a singular endpoint no further split can make normalization
    // reliable. Report it instead of exhausting the whole curve budget.
    if (norm(source.row[0]!) <= source.error || norm(source.row.at(-1)!) <= source.error) return undefined;
    return fitsClipTurn(source, a, b, left, right, span, low, high, radians);
  };
}

/**
 * A single convex cone about either real axis encloses the relative
 * quaternion. Its angular error is 2 atan(|imaginary| / |real|).
 *
 * @reference [Bézier convex hull and subdivision](https://sferrazza.cc/download/icra2017_appendix.pdf)
 */
function fitsClipTurn(
  source: ICurve, a: Turn, b: Turn, left: IAutoMovieVector3, right: IAutoMovieVector3,
  span: number, low: number, high: number, radians: number,
): boolean {
  const end = Q.dot(a, b) < 0 ? scale(b, -1) : b;
  const control = (q: Turn, rate: IAutoMovieVector3, factor: number) =>
    add(q, scale(Q.multiply({ ...rate, w: 0 }, q), factor));
  const play = restrict([a, control(a, left, span / 6), control(end, right, -span / 6), end], low, high);
  const error = (source.error + 128 * Number.EPSILON * hull(source.row)) * hull(play);
  const product = multiply(play.map(conjugate), source.row);
  const sign = Math.sign(product[0]!.w);
  return product.every(({ x, y, z, w }) => {
    const real = sign * w - error;
    return real > 0 && M.hypot(x, y, z) + error <= real * radians / 2;
  });
}
