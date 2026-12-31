import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import type { IContactCurve } from "./IContactCurve";
import type { IContactPiece } from "./IContactPiece";
import type { listTouchLinks } from "./listTouchLinks";
import { partitionTouchTracks } from "./partitionTouchTracks";
import { placeClipSpot } from "./placeClipSpot";
import { sweepClipLinks } from "./sweepClipLinks";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
type Jet = readonly [value: Range, rate: Range];
type Row = readonly Jet[];
type Polynomial = readonly Range[];
type Plan = ReturnType<typeof listTouchLinks>;

const ZERO: Range = [0, 0];
const ONE: Range = [1, 1];
const STILL: Jet = [ZERO, ZERO];

function point(value: number): Range {
  return value === 0 ? ZERO : value === 1 ? ONE : [value, value];
}

function negate(a: Range): Range {
  return a[0] === a[1] ? point(-a[0]) : [-a[1], -a[0]];
}

/** Keep exact endpoint sums, in particular a site offset cancelling its carrier. */
function sum(a: Range, b: Range): Range {
  if (a === ZERO) return b;
  if (b === ZERO) return a;
  function edge(x: number, y: number, upper: boolean): number {
    const total: number = x + y;
    const part: number = total - x;
    const tail: number = (x - (total - part)) + (y - part);
    return (upper ? tail > 0 : tail < 0) ? AutoMovieGeometryMath.adjacentFloat64(total, upper) : total;
  }
  const lo: number = edge(a[0], b[0], false);
  const hi: number = edge(a[1], b[1], true);
  return lo === hi ? point(lo) : [lo, hi];
}

function product(a: Range, b: Range): Range {
  if (a === ZERO || b === ZERO) return ZERO;
  if (a === ONE) return b;
  if (b === ONE) return a;
  if (a[0] === -1 && a[1] === -1) return negate(b);
  if (b[0] === -1 && b[1] === -1) return negate(a);
  return AutoMovieGeometryOutwardIntervalOperations.multiplyOutwardIntervals(a, b);
}

function quotient(a: Range, b: Range): Range {
  if (a[0] === 0 && a[1] === 0) return ZERO;
  if (a === ZERO || b === ONE) return a;
  if (a[0] === a[1] && a[0] === b[0] && b[0] === b[1]) return ONE;
  return AutoMovieGeometryOutwardIntervalOperations.divideOutwardIntervals(a, b);
}

function add(a: Jet, b: Jet): Jet {
  return [sum(a[0], b[0]), sum(a[1], b[1])];
}

function negative(a: Jet): Jet {
  return [negate(a[0]), negate(a[1])];
}

function multiply(a: Jet, b: Jet): Jet {
  return [product(a[0], b[0]), sum(product(a[0], b[1]), product(a[1], b[0]))];
}

function cross(a: Row, b: Row): Row {
  return [0, 1, 2].map((i) => {
    const j: number = (i + 1) % 3;
    const k: number = (i + 2) % 3;
    return add(multiply(a[j]!, b[k]!), negative(multiply(a[k]!, b[j]!)));
  });
}

/** Rotate by q / |q| without a square root, differentiating the normalization too. */
function rotate(q: Row, v: Row, inverse: boolean): Row | null {
  if (q[0]![0] === ZERO && q[1]![0] === ZERO && q[2]![0] === ZERO &&
      q[0]![1] === ZERO && q[1]![1] === ZERO && q[2]![1] === ZERO &&
      (q[3]![0][0] > 0 || q[3]![0][1] < 0)) return v;
  let norm: Jet = STILL;
  for (const component of q) norm = add(norm, multiply(component, component));
  if (norm[0][0] <= 0) return null;
  const scale: Range = quotient(point(2), norm[0]);
  const factor: Jet = [scale, negate(quotient(product(scale, norm[1]), norm[0]))];
  const w: Jet = inverse ? negative(q[3]!) : q[3]!;
  const first: Row = cross(q, v);
  const second: Row = cross(q, first);
  return v.map((c, i) => add(c, multiply(factor, add(second[i]!, multiply(w, first[i]!)))));
}

function constant(values: readonly number[]): Row {
  return values.map((value): Jet => [point(value), ZERO]);
}

function xyz(v: IAutoMovieVector3): Row {
  return constant([v.x, v.y, v.z]);
}

function turn(q: IAutoMovieQuaternion): Row {
  return constant([q.x, q.y, q.z, q.w]);
}

/** Bound a source polynomial and its analytic derivative by interval Horner evaluation. */
function polynomial(coefficients: Polynomial, t: Range): Jet {
  const last: number = coefficients.length - 1;
  let value: Range = coefficients[last]!;
  let rate: Range = ZERO;
  for (let i: number = last - 1; i >= 0; --i) {
    rate = sum(product(rate, t), value);
    value = sum(product(value, t), coefficients[i]!);
  }
  if (last < 2 || t[0] === t[1]) return [value, rate];
  if (last === 3 && rate[0] < 0 && rate[1] > 0) {
    // The quadratic derivative stays in the hull of its three Bernstein
    // coefficients on this interval. Opposing cubic terms in Horner form
    // can otherwise hide a certified speed even on a whole short key.
    const a = point(t[0]);
    const b = point(t[1]);
    const third = product(point(3), coefficients[3]!);
    const control = (x: Range, y: Range) => sum(coefficients[1]!,
      sum(product(coefficients[2]!, sum(x, y)), product(third, product(x, y))));
    const p = control(a, a);
    const q = control(a, b);
    const r = control(b, b);
    rate = [Math.max(rate[0], Math.min(p[0], q[0], r[0])), Math.min(rate[1], Math.max(p[1], q[1], r[1]))];
  }
  const at = (x: number): Range => {
    let y: Range = coefficients[last]!;
    for (let i: number = last - 1; i >= 0; --i)
      y = sum(product(y, point(x)), coefficients[i]!);
    return y;
  };
  if (rate[0] >= 0) return [[at(t[0])[0], at(t[1])[1]], rate];
  if (rate[1] <= 0) return [[at(t[1])[0], at(t[0])[1]], rate];
  // Mean value theorem at a turn. The natural interval alone loses cancellation.
  const centre: number = t[0] + (t[1] - t[0]) / 2;
  const near: Range = sum(at(centre), product(rate, sum(t, point(-centre))));
  return [[Math.max(value[0], near[0]), Math.min(value[1], near[1])], rate];
}

/** The ratio spans [0,1]. Sine rises on the shorter quaternion arc and cosine falls. */
function sine(angle: Range, speed: Range): Jet {
  const down = (x: number): number => AutoMovieGeometryMath.adjacentFloat64(x, false);
  const up = (x: number): number => AutoMovieGeometryMath.adjacentFloat64(x, true);
  return [
    [down(AutoMovieGeometryMath.sin(angle[0])), angle[1] >= Math.PI / 2 ? 1 : up(AutoMovieGeometryMath.sin(angle[1]))],
    product([down(AutoMovieGeometryMath.cos(angle[1])), up(AutoMovieGeometryMath.cos(angle[0]))], speed),
  ];
}

/** Normalize key time before evaluating Hermite. Only its derivative has units per second. */
function evaluateCurve(coefficients: readonly Polynomial[], elapsed: Range, span: Range): Row {
  const u = quotient(elapsed, span);
  return coefficients.map((c): Jet => {
    const [value, rate] = polynomial(c, u);
    return [value, quotient(rate, span)];
  });
}

/** An enclosure outside binary64 is inconclusive, never evidence of absence. */
function enclose<T>(read: () => T): T | null {
  try {
    return read();
  } catch (error) {
    if (error instanceof Error && error.name === "SolverRefusal" &&
        "termination" in error && error.termination === "nonfinite") return null;
    throw error;
  }
}

/** Use the exact source segment, including its incoming and outgoing tangents. */
function curve(track: IAutoMovieTrack | null, rest: Row, index: number): IContactCurve {
  const fixed = (row: Row): IContactCurve => ({
    read: () => row, fixed: true, coefficients: row.map(([value]) => [value]), origin: 0, duration: ONE,
  });
  if (track === null) return fixed(rest);
  const { interpolation, times, values } = track;
  const cubic: boolean = interpolation === "cubicspline";
  const width: number = rest.length;
  const stride: number = width * (cubic ? 3 : 1);
  const base: number = stride * Math.max(index, 0) + (cubic ? width : 0);
  const a: number[] = values.slice(base, base + width);
  if (index < 0 || index + 1 >= times.length || interpolation === "step") return fixed(constant(a));
  const origin: number = times[index]!;
  const span: Range = sum(point(times[index + 1]!), point(-origin));
  const b: number[] = values.slice(base + stride, base + stride + width);
  if (width === 4 && !cubic) {
    const dot: number = a.reduce((total, component, i) => total + component * b[i]!, 0);
    if (dot < 0) for (let i: number = 0; i < 4; ++i) b[i] = -b[i]!;
    if (a.every((component, i) => component === b[i])) return fixed(constant(a));
    // Same normalized-chord switch as Geometry's prepareSlerp.
    if (Math.abs(dot) <= 0.9995) {
      const theta: Range = point(AutoMovieGeometryMath.acos(Math.abs(dot)));
      const read = (time: Range): Row => {
        const rate: Range = quotient(theta, span);
        const angle: Range = product(sum(time, point(-origin)), rate);
        // The common denominator sin(theta) cancels in the normalized rotation.
        const left: Jet = sine(sum(theta, negate(angle)), negate(rate));
        const right: Jet = sine(angle, rate);
        return a.map((component, i) => add(
          multiply(left, [point(component), ZERO]), multiply(right, [point(b[i]!), ZERO]),
        ));
      };
      return { fixed: false, read, coefficients: null, origin, duration: span };
    }
  }
  const coefficients: Polynomial[] = a.map((value, i): Polynomial => {
    const delta: Range = sum(point(b[i]!), point(-value));
    if (!cubic) return delta === ZERO ? [point(value)] : [point(value), delta];
    const out = scaleTangent(values[base + width + i]!, span);
    const incoming = scaleTangent(values[base + stride - width + i]!, span);
    if (delta === ZERO && out === ZERO && incoming === ZERO) return [point(value)];
    const left = sum(delta, negate(out));
    const right = sum(incoming, negate(delta));
    const quadratic = sum(sum(left, left), negate(right));
    const third = sum(right, negate(left));
    if (third === ZERO && quadratic === ZERO) return [point(value), out];
    return [point(value), out, quadratic, third];
  });
  if (coefficients.every((row) => row.length === 1)) return fixed(constant(a));
  return {
    fixed: false, coefficients, origin, duration: span,
    read: (time) => evaluateCurve(coefficients, sum(time, point(-origin)), span),
  };
}

interface ILink {
  readonly parent: number;
  readonly position: IContactCurve;
  readonly rotation: IContactCurve;
  readonly scale: IContactCurve;
}

interface ILocal {
  readonly position: Row;
  readonly rotation: Row;
  readonly signs: readonly number[];
  readonly size: Row;
}

/**
 * Work in the common ancestor's axes. Its rigid motion cancels, its scale does not.
 * Carry reflections on their own axes. The accumulated X reflection
 * at the support recovers the frame convention of sweepClipLinks.
 */
function relative(
  links: readonly ILink[],
  up: readonly number[],
  down: readonly number[],
  pointAt: Row,
  supportAt: Row,
  supportTurn: Row,
  time: Range,
  degree: number | null,
): Row | null {
  const locals: ILocal[] = [];
  const offset: boolean = degree === null || degree === 0;
  for (const { parent, position, rotation, scale } of links) {
    const wide: Row | undefined = locals[parent]?.size;
    const size: Row = scale.read(time);
    const signs: number[] = [];
    for (const [component] of size) {
      if (component[0] < 0 && component[1] >= 0) return null;
      signs.push(component[0] < 0 ? -1 : 1);
    }
    const v: Row = degree === null ? position.read(time)
      : position.coefficients!.map((row): Jet => [row[degree] ?? ZERO, ZERO]);
    locals.push({
      position: wide ? v.map((c, i) => multiply(c, wide[i]!)) : v,
      rotation: rotation.read(time), signs,
      size: size.map((c, i) => {
        const length: Jet = signs[i]! < 0 ? negative(c) : c;
        return wide ? multiply(length, wide[i]!) : length;
      }),
    });
  }
  let result: Row = offset ? pointAt : [STILL, STILL, STILL];
  for (const index of up) {
    const { position, rotation, signs } = locals[index]!;
    const moved: Row | null = rotate(rotation, result.map((c, i) => signs[i]! < 0 ? negative(c) : c), false);
    if (moved === null) return null;
    result = moved.map((c, i) => add(position[i]!, c));
  }
  for (const index of down) {
    const { position, rotation, signs } = locals[index]!;
    const moved: Row | null = rotate(rotation, result.map((c, i) => add(c, negative(position[i]!))), true);
    if (moved === null) return null;
    result = moved.map((c, i) => signs[i]! < 0 ? negative(c) : c);
  }
  if (offset) result = result.map((c, i) => add(c, negative(supportAt[i]!)));
  // The remaining X reflection affects neither height nor the norm of velocity.
  return rotate(supportTurn, result, true);
}

/**
 * Partition at every active source key, independently of pose reduction.
 *
 * @reference [ForwardDiff](https://juliadiff.org/ForwardDiff.jl/stable/dev/how_it_works/) for dual numbers.
 * @reference [Boost Interval](https://www.boost.org/doc/libs/latest/libs/numeric/interval/doc/interval.htm) for outward inclusion.
 * @reference [Shoemake](https://splines.readthedocs.io/en/latest/rotation/slerp.html) for shorter-arc sine weights.
 */
export function* prepareTouchMotion(
  plan: Plan,
  touch: Pick<IClipTouch, "point" | "support">,
  duration: number,
): Generator<IContactPiece> {
  const { links, point: tip, support } = plan;
  const up: number[] = [];
  for (let i: number = tip; i >= 0; i = links[i]!.parent) up.push(i);
  const down: number[] = [];
  for (let i: number = support; i >= 0; i = links[i]!.parent) down.push(i);
  while (up.length && up.at(-1) === down.at(-1)) {
    up.pop();
    down.pop();
  }
  down.reverse();
  const active: Set<number> = new Set([...up, ...down]);
  const base: Row = xyz(touch.point.at.position);
  const anchor: Row = xyz(touch.support.at.position);
  const axes: Row = turn(touch.support.at.rotation);
  const partition = plan.partition?.duration === duration ? plan.partition
    : partitionTouchTracks(links, active, duration);
  if (plan.curves) plan.partition = partition;
  const { times, steps, updates } = partition;
  const cursors = new Map<IAutoMovieTrack, number>();
  const channels: Map<IAutoMovieTrack, IContactCurve> = new Map();
  let invalid = false;
  const segment = (track: IAutoMovieTrack | null, rest: Row, start: number): IContactCurve => {
    if (track === null) return curve(null, rest, -1);
    const index = updates.get(start)?.get(track) ?? cursors.get(track) ?? -1;
    if (index !== cursors.get(track) || !channels.has(track)) {
      cursors.set(track, index);
      const cached = plan.curves?.get(track);
      const value = cached?.get(index) ?? enclose(() => curve(track, rest, index));
      if (!value) {
        invalid = true;
        return curve(null, rest, -1);
      }
      channels.set(track, value);
      if (plan.curves && !cached) plan.curves.set(track, new Map([[index, value]]));
      else if (cached) cached.set(index, value);
    }
    return channels.get(track)!;
  };
  let cut: boolean = false;
  for (let k: number = 1; k < times.length; ++k) {
    invalid = false;
    const start: number = times[k - 1]!;
    const end: number = times[k]!;
    const prepare = (at: number): ILink[] => links.map((link: IClipLink, i: number): ILink => ({
      parent: link.parent,
      position: segment(active.has(i) ? link.translation : null, xyz(link.rest.translation), at),
      rotation: segment(active.has(i) ? link.rotation : null, turn(link.rest.rotation), at),
      scale: segment(link.scale, xyz(link.rest.scale), at),
    }));
    const local = prepare(start);
    const clock = local.find(({ position }) => !position.fixed)?.position;
    const different = clock && local.some(({ position }) => !position.fixed &&
      (position.origin !== clock.origin || position.duration[0] !== clock.duration[0] ||
       position.duration[1] !== clock.duration[1]));
    // Rebase affine translations only when every new coefficient can be
    // represented exactly. Otherwise keep the native interval evaluator.
    if (different) {
      for (const [i, row] of local.entries()) {
        if (row.position.fixed) continue;
        const position = rebase(row.position, start, end);
        if (position) local[i] = { ...row, position };
      }
    }
    const evaluate = (time: Range, degree: number | null): Row | null =>
      enclose(() => relative(local, up, down, base, anchor, axes, time, degree));
    // Only constant linear maps preserve translation degree. Combine each
    // coefficient once, then all subdivisions use the same three cubics.
    const origin = different ? start : clock?.origin ?? start;
    const duration = different ? sum(point(end), point(-start)) : clock?.duration ?? ONE;
    const simple = !invalid && local.every(({ rotation, scale, position }) =>
      rotation.fixed && scale.fixed && (position.fixed || (position.origin === origin &&
        position.duration[0] === duration[0] && position.duration[1] === duration[1])));
    const coefficients: Range[][] = [[], [], []];
    if (simple) {
      let count: number = 1;
      for (const { position } of local)
        for (const row of position.coefficients!) count = Math.max(count, row.length);
      for (let degree: number = 0; degree < count; ++degree) {
        const row: Row | null = evaluate(point(start), degree);
        if (row === null) {
          invalid = true;
          break;
        }
        row.forEach(([value], axis) => coefficients[axis]!.push(value));
      }
    }
    const failed = invalid;
    const read: IContactPiece["read"] = (first, last) => {
      if (failed) return null;
      const time: Range = [first, last];
      const row: Row | null = simple && coefficients[0]!.length
        ? enclose(() => evaluateCurve(coefficients, sum(time, point(-origin)), duration))
        : evaluate(time, null);
      return row && [row[1]![0], row[0]![1], row[1]![1], row[2]![1]];
    };
    // Compare the two held rows, retaining the next one in the channel
    // cursor. The last key still owns the value exactly at the duration.
    let cutAfter: boolean = false;
    let uncertainCut = false;
    for (const track of steps.get(end) ?? []) {
      const before: Row = channels.get(track)!.read(point(start));
      const after: Row = segment(track, before, end).read(point(end));
      if (before.some(([value], i) => value[0] !== after[i]![0][0])) cutAfter = true;
    }
    if (cutAfter) {
      // Evaluate both limits at the same clock. A different encoding, a
      // leaf scale or a common movement need not change either relative frame.
      const next = local.map((row, i) => {
        const link = links[i]!;
        const after = (track: IAutoMovieTrack | null, current: IContactCurve): IContactCurve =>
          track?.interpolation === "step" ? channels.get(track) ?? current : current;
        return {
          parent: row.parent, position: after(link.translation, row.position),
          rotation: after(link.rotation, row.rotation), scale: after(link.scale, row.scale),
        };
      });
      // Transform only the translations that change. Subtract the two
      // sides in common axes before differencing in time. Thus identical
      // fractional steps cancel without forming a rounded local delta.
      const contributions = (rows: ILink[]) => relative(rows.map((row, i) => {
        if (local[i]!.position !== next[i]!.position) return row;
        return { ...row, position: { ...row.position, read: () => [STILL, STILL, STILL] } };
      }), up, down, [STILL, STILL, STILL], [STILL, STILL, STILL], axes, point(end), null);
      const shift = local.every((row, i) => row.rotation === next[i]!.rotation && row.scale === next[i]!.scale)
        ? enclose(() => {
          const a = contributions(local);
          const b = contributions(next);
          return a && b && b.map((v, i) => add(v, negative(a[i]!)));
        })
        : null;
      const pose = (rows: ILink[]) => {
        const frame = sweepClipLinks(links, (link) => {
          const i = indices.get(link)!;
          const row = rows[i]!;
          const values = (channel: IContactCurve) => channel.read(point(end)).map(([v]) => v[0] / 2 + v[1] / 2);
          const [x, y, z] = values(row.position);
          const [a, b, c, w] = values(row.rotation);
          const [sx, sy, sz] = values(row.scale);
          return {
            translation: { x: x!, y: y!, z: z! },
            rotation: { x: a!, y: b!, z: c!, w: w! },
            scale: { x: sx!, y: sy!, z: sz! },
          };
        });
        const p = placeClipSpot(frame, { link: tip, at: touch.point.at });
        const s = placeClipSpot(frame, { link: support, at: touch.support.at });
        const back = AutoMovieGeometryQuaternion.inverse(s.rotation);
        return {
          rotation: AutoMovieGeometryQuaternion.multiply(back, p.rotation),
          position: AutoMovieGeometryQuaternion.rotateVector(back, {
            x: p.position.x - s.position.x, y: p.position.y - s.position.y, z: p.position.z - s.position.z,
          }),
        };
      };
      const indices = new Map(links.map((link, i) => [link, i]));
      if (shift && !failed && !invalid) {
        cutAfter = shift.some(([[lo, hi]]) => lo !== 0 || hi !== 0);
        uncertainCut = cutAfter && shift.every(([[lo, hi]]) => lo <= 0 && hi >= 0);
      }
      const before = shift ? null : enclose(() => pose(local));
      const after = shift ? null : enclose(() => pose(next));
      if (!failed && !invalid && before && after) {
        const a = before.rotation;
        const b = after.rotation;
        const same = (a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w) ||
          (a.x === -b.x && a.y === -b.y && a.z === -b.z && a.w === -b.w);
        cutAfter = !same || before.position.x !== after.position.x ||
          before.position.y !== after.position.y || before.position.z !== after.position.z;
      }
    }
    const affine = !failed && simple && coefficients[0]!.length === 2 && duration[0] === duration[1] &&
      coefficients.every((row) => row[1]![0] === row[1]![1]) && coefficients[1]![0]![0] === coefficients[1]![0]![1]
      ? { duration: duration[0], delta: coefficients.map((row) => row[1]![0]), height: coefficients[1]![0]![0] }
      : undefined;
    const speedMonotone = (first: number, last: number): boolean => {
      if (!simple || failed || coefficients[0]!.length !== 4) return false;
      const u = quotient(sum([first, last], point(-origin)), duration);
      let dot = ZERO;
      for (const row of coefficients) {
        const acceleration = sum(product(point(2), row[2]!), product(product(point(6), row[3]!), u));
        dot = sum(dot, product(polynomial(row, u)[1], acceleration));
      }
      return dot[0] > 0 || dot[1] < 0;
    };
    yield {
      start, end, cut, cutAfter, uncertainCut, origin, speedMonotone, ...(affine && { affine }),
      ...(!failed && simple && duration[0] === duration[1] && coefficients[1]!.every(([a, b]) => a === b)
        ? { height: coefficients[1]!.map(([a]) => a), duration: duration[0] } : {}),
      ...(!failed && simple && duration[0] === duration[1] &&
          coefficients.every((row) => row.every(([a, b]) => a === b))
        ? { coefficients: coefficients.map((row) => row.map(([v]) => v)) } : {}),
      fixed: failed || (simple && coefficients[0]!.length === 1), read,
      leavesPlane: simple && coefficients[1]!.some(([lo, hi]) => lo > 0 || hi < 0),
    };
    cut = cutAfter;
  }
}

/** Avoid rounding an exactly representable tangent out of the polynomial path. */
function scaleTangent(value: number, span: Range): Range {
  const productValue = value * span[0];
  // An overflowing product cannot be a term of the exact cancellation.
  if (span[0] === span[1] && !AutoMovieGeometryMath.overflowsBinary64(productValue) &&
      AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[value, span[0]], [-productValue]]) === 0) return point(productValue);
  return product(point(value), span);
}

/** Clear the native denominator to certify both coefficients of the restricted line. */
function rebase(source: IContactCurve, start: number, end: number): IContactCurve | undefined {
  const d = source.duration[0];
  if (!source.coefficients || d !== source.duration[1]) return undefined;
  const coefficients: Polynomial[] = [];
  for (const row of source.coefficients) {
    if (row.length === 1) {
      coefficients.push(row);
      continue;
    }
    if (row.length !== 2 || row.some(([lo, hi]) => lo !== hi)) return undefined;
    const a = row[0]![0];
    const v = row[1]![0];
    const b = a + v * ((start - source.origin) / d);
    const w = v * ((end - start) / d);
    // Keep the original line if either rebased coefficient overflows.
    if (AutoMovieGeometryMath.overflowsBinary64(b) || AutoMovieGeometryMath.overflowsBinary64(w) ||
        AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[a, d], [v, start], [-v, source.origin], [-b, d]]) !== 0 ||
        AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[v, end], [-v, start], [-w, d]]) !== 0) return undefined;
    coefficients.push([point(b), point(w)]);
  }
  return { ...source, coefficients, origin: start, duration: sum(point(end), point(-start)) };
}
