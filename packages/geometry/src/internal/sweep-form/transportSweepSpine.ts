import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { missGeometry } from "../geometry-result/missGeometry";
import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { weldDistance } from "../mesh-topology/weldDistance";
import { locateSpan } from "../sorted-search/locateSpan";
import { TRANSPORT_TWIST } from "../surface-frame/engineViewAxis/TRANSPORT_TWIST";
import { boundReflectionTwist } from "../surface-frame/engineViewAxis/boundReflectionTwist";
import { TRANSPORT_SWEEP_SPINE_DENSITY } from "./TRANSPORT_SWEEP_SPINE_DENSITY";

// Keep the welded chord and its square in range, including the shortest
// subnormal input. Power-of-two scaling preserves ordinary chord shares.
const LOW: number = powerOfTwo(-400);
const HIGH: number = powerOfTwo(400);
const UP: number = powerOfTwo(650);
const DOWN: number = powerOfTwo(-650);

function coordinateScale(reach: number): number {
  return reach > HIGH ? DOWN : reach > 0 && reach < LOW ? UP : 1;
}

/**
 * Allocate a spine transport for at least two points.
 *
 * Every path of two different points gets a curve. Points that fall together count
 * once. Where the path turns back on itself its speed vanishes, and it takes the
 * direction in which it goes on, so the section stands square there on both sides.
 *
 * One double reflection carries the first axis over each step. The steps are as long as
 * `boundReflectionTwist` lets them be, so the axis turns about the path by at most
 * `TRANSPORT_TWIST` too much or too little. Beside a cusp or a very tight turn the bound
 * proves nothing, and the steps end at the greatest density.
 *
 * @param frames Whether to prepare the section axes of the whole path, of its start alone
 *   or none.
 */
export function transportSweepSpine(
  count: number,
  frames: boolean | "start",
  sources?: readonly number[],
): IAutoMovieSweepTransport {
  if (!Number.isSafeInteger(count) || count < 2)
    throw new Error("sweep spine needs at least two points");
  const n: number = count;
  const points: Float64Array = new Float64Array(3 * n);
  const normal: Float64Array = new Float64Array(3);
  const start: Float64Array = new Float64Array(3);
  const end: Float64Array = new Float64Array(3);
  const knots: Float64Array = new Float64Array(n);
  // per segment: p0, p1, m0, m1
  const segments: Float64Array = new Float64Array(12 * (n - 1));
  // per entry: origin, first axis, normal, share of its segment
  let table: Float64Array = new Float64Array(frames ? STRIDE : 0);
  let entries: number = 1;
  // the first entry of each segment
  const firsts: Int32Array = new Int32Array(frames === true ? n - 1 : 0);
  // velocities at both ends of a step, per share of the segment
  const rates: Float64Array = new Float64Array(frames === true ? 6 : 0);
  let fixedAxis = false;
  const weights: [number, number, number, number] = [0, 0, 0, 0];
  // the points that differ from the one before them, and how many they are
  const places: Int32Array = new Int32Array(n);
  let m: number = n;
  let length: number = 0;
  let scale: number = 1;
  // distance within which two places of the path are one
  let near: number = 0;

  function control(k: number, axis: number): number {
    return points[3 * places[k]! + axis]! * scale;
  }
  // The endpoint phantom chord repeats the adjacent chord. Evaluate its
  // slope directly so extrapolating an absolute coordinate cannot overflow.
  function slope(k: number, axis: number, before: number, after: number): number {
    const current: number = control(k, axis);
    if (k === 0) return (control(1, axis) - current) / after;
    if (k === m - 1) return (current - control(k - 1, axis)) / before;
    const last: number = control(k - 1, axis);
    const next: number = control(k + 1, axis);
    return (current - last) / before - (next - last) / (before + after) +
      (next - current) / after;
  }
  // a declared end direction replaces the derivative's own and keeps its speed
  function steer(base: number, direction: Float64Array): void {
    const factor: number = coordinateScale(
      Math.max(Math.abs(direction[0]!), Math.abs(direction[1]!), Math.abs(direction[2]!)),
    );
    const size: number = hypotBinary64(
      direction[0]! * factor,
      direction[1]! * factor,
      direction[2]! * factor,
    );
    if (size === 0) return;
    const speed: number = hypotBinary64(
      segments[base]!,
      segments[base + 1]!,
      segments[base + 2]!,
    );
    for (let a: number = 0; a < 3; ++a)
      segments[base + a] = ((direction[a]! * factor) / size) * speed;
  }
  function clamp(u: number): number {
    return Math.min(1, Math.max(0, u));
  }
  function pointAtSpan(
    k: number,
    s: number,
    out: Float64Array,
    offset: number,
  ): void {
    const g: number = 12 * k;
    if (s === 0 || s === 1) {
      for (let a: number = 0; a < 3; ++a)
        out[offset + a] = segments[g + (s === 0 ? 0 : 3) + a]!;
      return;
    }
    cubicHermiteBasis(s, 0, weights);
    for (let a: number = 0; a < 3; ++a) out[offset + a] = segments[g + a]! + mix(g, a);
  }
  function point(u: number, out: Float64Array, offset: number): void {
    const c: number = clamp(u);
    const k: number = locateSpan(knots, c, m - 1);
    const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
    pointAtSpan(k, s, out, offset);
    restorePoint(out, offset);
  }
  function restorePoint(out: Float64Array, offset: number): void {
    if (scale === 1) return;
    for (let a: number = 0; a < 3; ++a) out[offset + a]! /= scale;
  }
  // Relative coordinates keep a translated planar span exactly planar.
  // The two position weights sum to one for values and zero for derivatives.
  function mix(g: number, a: number): number {
    return (segments[g + 3 + a]! - segments[g + a]!) * weights[2] +
      (segments[g + 6 + a]! * weights[1] + segments[g + 9 + a]! * weights[3]);
  }
  function tangentAtSpan(
    k: number,
    s: number,
    out: Float64Array,
    offset: number,
  ): void {
    const g: number = 12 * k;
    cubicHermiteBasis(s, 1, weights);
    if (direct(g, 1, out, offset)) return;
    // Where the speed vanishes, the path leaves along its acceleration and comes
    // in at its end against it.
    cubicHermiteBasis(s, 2, weights);
    if (direct(g, s === 1 ? -1 : 1, out, offset)) return;
    // The chord, whose ends differ, when that vanishes too.
    weights[0] = -1;
    weights[1] = 0;
    weights[2] = 1;
    weights[3] = 0;
    direct(g, 1, out, offset, 0);
  }
  function tangent(u: number, out: Float64Array, offset: number): void {
    const c: number = clamp(u);
    const k: number = locateSpan(knots, c, m - 1);
    const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
    tangentAtSpan(k, s, out, offset);
  }
  // write the unit direction of the segment at g by the weights last written, unless it is no longer than its rounding
  function direct(
    g: number,
    sign: 1 | -1,
    out: Float64Array,
    offset: number,
    least: number = near,
  ): boolean {
    const x: number = mix(g, 0);
    const y: number = mix(g, 1);
    const z: number = mix(g, 2);
    const size: number = sign * hypotBinary64(x, y, z);
    if (Math.abs(size) <= least) return false;
    out[offset] = x / size;
    out[offset + 1] = y / size;
    out[offset + 2] = z / size;
    return true;
  }
  // the first axis carried from table entry i to a point with the given origin and normal, written at out[offset]
  function reflect(
    i: number,
    origin: Float64Array,
    o: number,
    unit: Float64Array,
    t: number,
    out: Float64Array,
    offset: number,
  ): void {
    const e: number = STRIDE * i;
    const v1x: number = origin[o]! - table[e]!;
    const v1y: number = origin[o + 1]! - table[e + 1]!;
    const v1z: number = origin[o + 2]! - table[e + 2]!;
    const c1: number = v1x * v1x + v1y * v1y + v1z * v1z;
    let x: number = table[e + 3]!;
    let y: number = table[e + 4]!;
    let z: number = table[e + 5]!;
    // At a reversal the first axis is shared by both tangent planes. A
    // second reflection in their rounded difference would choose an arbitrary
    // direction.
    const cosine: number =
      table[e + 6]! * unit[t]! +
      table[e + 7]! * unit[t + 1]! +
      table[e + 8]! * unit[t + 2]!;
    const turns: boolean = cosine > -(1 - REVERSAL_ROUNDING);
    if (turns && c1 <= near * near) {
      // Coincident places have no chord. Turn by the least angle between their normals.
      const mx: number = table[e + 6]! + unit[t]!;
      const my: number = table[e + 7]! + unit[t + 1]!;
      const mz: number = table[e + 8]! + unit[t + 2]!;
      const km: number =
        (2 / (mx * mx + my * my + mz * mz)) * (mx * x + my * y + mz * z);
      x -= mx * km;
      y -= my * km;
      z -= mz * km;
    } else if (turns) {
      const kx: number = (2 / c1) * (v1x * x + v1y * y + v1z * z);
      x -= v1x * kx;
      y -= v1y * kx;
      z -= v1z * kx;
      const kt: number =
        (2 / c1) *
        (v1x * table[e + 6]! + v1y * table[e + 7]! + v1z * table[e + 8]!);
      const v2x: number = unit[t]! - (table[e + 6]! - v1x * kt);
      const v2y: number = unit[t + 1]! - (table[e + 7]! - v1y * kt);
      const v2z: number = unit[t + 2]! - (table[e + 8]! - v1z * kt);
      const c2: number = v2x * v2x + v2y * v2y + v2z * v2z;
      // The first reflection alone already gives the direction where the path turned back.
      if (c2 > weldDistance(1) * weldDistance(1)) {
        const k2: number = (2 / c2) * (v2x * x + v2y * y + v2z * z);
        x -= v2x * k2;
        y -= v2y * k2;
        z -= v2z * k2;
      }
    }
    // remove the rounding drift off the plane before the next step
    const along: number = x * unit[t]! + y * unit[t + 1]! + z * unit[t + 2]!;
    x -= unit[t]! * along;
    y -= unit[t + 1]! * along;
    z -= unit[t + 2]! * along;
    const size: number = hypotBinary64(x, y, z);
    out[offset] = x / size;
    out[offset + 1] = y / size;
    out[offset + 2] = z / size;
  }
  // hold at least so many entries, keeping those that stand
  function reserve(count: number): void {
    if (STRIDE * count <= table.length) return;
    const held: Float64Array = table;
    table = new Float64Array(
      Math.max(STRIDE * (SPARE * (n - 1) + 1), 2 * held.length),
    );
    table.set(held);
  }
  function rateAtSpan(k: number, s: number, offset: number): void {
    cubicHermiteBasis(s, 1, weights);
    for (let a: number = 0; a < 3; ++a) rates[offset + a] = mix(12 * k, a);
  }
  // bound the twist, in radians, that a step from the last entry to the next adds
  function departure(step: number): number {
    const to: number = STRIDE * entries;
    const [a, c]: AutoMovieVector3Tuple[] = [0, 3].map(
      (at: number): AutoMovieVector3Tuple => [rates[at]!, rates[at + 1]!, rates[at + 2]!],
    );
    // The mean of the three Bernstein controls of the velocity is the chord per share.
    const middle = (axis: 0 | 1 | 2): number =>
      (3 * (table[to + axis]! - table[to - STRIDE + axis]!)) / step - a![axis] - c![axis];
    return boundReflectionTwist(a!, [middle(0), middle(1), middle(2)], c!);
  }
  // carry the last entry over segment k in steps that each keep to their share of the twist
  function walk(k: number): void {
    let from: number = 0;
    let step: number = 1;
    rateAtSpan(k, 0, 0);
    while (from < 1) {
      const to: number = from + step;
      reserve(entries + 1);
      const e: number = STRIDE * entries;
      pointAtSpan(k, to, table, e);
      rateAtSpan(k, to, 3);
      const share: number = departure(step) / ((TRANSPORT_TWIST * step) / (m - 1));
      if (share > 1 && step * TRANSPORT_SWEEP_SPINE_DENSITY > 1) {
        step /= 2;
        continue;
      }
      tangentAtSpan(k, to, table, e + 6);
      table[e + 9] = to;
      reflect(entries - 1, table, e, table, e + 6, table, e + 3);
      ++entries;
      rates.copyWithin(0, 3, 6);
      from = to;
      // The bound grows with the fourth power of the step, and its share with the first.
      if (share <= 1 / 8 && (from / step) % 2 === 0) step *= 2;
    }
  }
  // The next segment starts at the same place. Where the speed vanishes there, it can look another way.
  function enter(k: number): void {
    reserve(entries + 1);
    const e: number = STRIDE * entries;
    pointAtSpan(k, 0, table, e);
    tangentAtSpan(k, 0, table, e + 6);
    table[e + 9] = 0;
    reflect(entries - 1, table, e, table, e + 6, table, e + 3);
    ++entries;
  }
  // the last entry of segment k at or before a share of it
  function entryAt(k: number, s: number): number {
    let low: number = firsts[k]!;
    let high: number = (k + 2 < m ? firsts[k + 1]! : entries) - 1;
    while (low < high) {
      const middle: number = (low + high + 1) >> 1;
      if (table[STRIDE * middle + 9]! <= s) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  function updateChecked(): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    const warnings: IAutoMovieGeometryError[] = [];
    function tell(reason: string, path: string, value: unknown): void {
      warnings.push({
        ...missGeometry("surface", reason, { path, value }),
        severity: "warning",
      });
    }
    function told(k: number): void {
      const place = sources?.[places[k]!] ?? places[k]!;
      tell(
        `sweep spine doubles back at point ${place}, where its section stands square`,
        `$input.spine.points[${place}]`,
        [points[3 * places[k]!], points[3 * places[k]! + 1], points[3 * places[k]! + 2]],
      );
    }
    let reach: number = 0;
    for (const value of points) reach = Math.max(reach, Math.abs(value));
    const priorScale: number = scale;
    scale = coordinateScale(reach);
    const tolerance: number = weldDistance(reach * scale);
    const priorCount: number = m;
    let total: number = 0;
    places[0] = 0;
    knots[0] = 0;
    m = 1;
    // the chord before the last point taken
    let bx: number = 0;
    let by: number = 0;
    let bz: number = 0;
    let before: number = 0;
    for (let k: number = 1; k < n; ++k) {
      const ax: number = points[3 * k]! * scale - control(m - 1, 0);
      const ay: number = points[3 * k + 1]! * scale - control(m - 1, 1);
      const az: number = points[3 * k + 2]! * scale - control(m - 1, 2);
      const chord: number = hypotBinary64(ax, ay, az);
      if (chord <= tolerance) {
        tell(
          `sweep spine points ${sources?.[places[m - 1]!] ?? places[m - 1]} and ${sources?.[k] ?? k} coincide and count once`,
          `$input.spine.points[${sources?.[k] ?? k}]`,
          [points[3 * k], points[3 * k + 1], points[3 * k + 2]],
        );
        continue;
      }
      if (
        before > 0 &&
        bx * ax + by * ay + bz * az <=
          -(1 - REVERSAL_ROUNDING) * before * chord
      )
        told(m - 1);
      // Borrow the outgoing slope slot until this span is assembled.
      segments[12 * (m - 1) + 6] = Math.sqrt(chord);
      total += chord;
      knots[m] = total;
      places[m] = k;
      ++m;
      bx = ax;
      by = ay;
      bz = az;
      before = chord;
    }
    if (m < 2) {
      m = priorCount;
      scale = priorScale;
      return refuseGeometry("surface", "sweep spine points all coincide", {
        path: "$input.spine.points",
        value: [...points],
      });
    }
    near = tolerance;
    length = total / scale;
    for (let k: number = 0; k < m; ++k) knots[k] = knots[k]! / total;
    let span: number = segments[6]!;
    let previousSpan: number = span;
    for (let k: number = 0; k + 1 < m; ++k) {
      const g: number = 12 * k;
      const next: number = k + 2 < m ? segments[g + 18]! : span;
      for (let a: number = 0; a < 3; ++a) {
        segments[g + a] = control(k, a);
        segments[g + 3 + a] = control(k + 1, a);
        // Adjacent spans share a derivative in centripetal coordinates.
        // Store it unscaled in the preceding end slot until both spans read it.
        const left: number = k === 0 ? slope(0, a, span, span) : segments[g - 3 + a]!;
        if (k > 0) segments[g - 3 + a] = left * previousSpan;
        segments[g + 6 + a] = left * span;
        const right: number = slope(k + 1, a, span, next);
        segments[g + 9 + a] = k + 2 < m ? right : right * span;
      }
      previousSpan = span;
      span = next;
    }
    steer(6, start);
    steer(12 * (m - 2) + 9, end);
    if (frames) {
      pointAtSpan(0, 0, table, 0);
      tangentAtSpan(0, 0, table, 6);
      if (!seed(normal)) {
        tell(
          "sweep spine normal is parallel to its first tangent, so its first section axis is taken across it",
          "$input.spine.normal",
          [...normal],
        );
        // The world axis least along the tangent is never parallel to it.
        const ax: number = Math.abs(table[6]!);
        const ay: number = Math.abs(table[7]!);
        const az: number = Math.abs(table[8]!);
        const least: 0 | 1 | 2 =
          ay < ax ? (az < ay ? 2 : 1) : az < ax ? 2 : 0;
        seed(UNIT_AXES[least]);
      }
    }
    if (frames === true) {
      // Constant coordinates and zero endpoint rates remain constant on
      // the whole Hermite span, including a plane away from the origin.
      fixedAxis = true;
      for (let axis: number = 0; axis < 3 && fixedAxis; ++axis) {
        if (table[axis + 3] === 0) continue;
        for (let i: number = axis; i < 12 * (m - 1); i += 12)
          if (segments[i] !== segments[i + 3] || segments[i + 6] !== 0 || segments[i + 9] !== 0) {
            fixedAxis = false;
            break;
          }
      }
      entries = 1;
      for (let k: number = 0; !fixedAxis && k + 1 < m; ++k) {
        if (k > 0) enter(k);
        firsts[k] = entries - 1;
        walk(k);
      }
    }
    return warnings.length === 0
      ? { success: true, value: null }
      : { success: true, value: null, warnings };
  }
  // write the first table entry's axis as the part of a direction across its tangent, unless none is left
  function seed(toward: ArrayLike<number>): boolean {
    const factor: number = coordinateScale(
      Math.max(Math.abs(toward[0]!), Math.abs(toward[1]!), Math.abs(toward[2]!)),
    );
    const a: number = toward[0]! * factor;
    const b: number = toward[1]! * factor;
    const c: number = toward[2]! * factor;
    const dot: number = a * table[6]! + b * table[7]! + c * table[8]!;
    const x: number = a - table[6]! * dot;
    const y: number = b - table[7]! * dot;
    const z: number = c - table[8]! * dot;
    const size: number = hypotBinary64(x, y, z);
    if (size <= LEAST_NORMAL_ANGLE * hypotBinary64(a, b, c)) return false;
    table[3] = x / size;
    table[4] = y / size;
    table[5] = z / size;
    return true;
  }
  function update(): void {
    const result = updateChecked();
    if (!result.success) throw new Error(readGeometryFailureReason(result));
  }
  function frame(u: number, out: Float64Array, offset: number): void {
    if (!frames) throw new Error("this spine transport carries no frames");
    const c: number = clamp(u);
    if (frames === "start" && c > 0)
      throw new Error("this spine transport carries its start frame alone");
    const k: number = locateSpan(knots, c, m - 1);
    const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
    const i: number = fixedAxis || frames === "start" ? 0 : entryAt(k, s);
    const at: number = STRIDE * i;
    if (!fixedAxis && table[at + 9] === s) {
      for (let a: number = 0; a < 6; ++a) out[offset + a] = table[at + a]!;
      for (let a: number = 0; a < 3; ++a)
        out[offset + 9 + a] = table[at + 6 + a]!;
    } else {
      pointAtSpan(k, s, out, offset);
      tangentAtSpan(k, s, out, offset + 9);
      if (fixedAxis)
        for (let a: number = 0; a < 3; ++a) out[offset + 3 + a] = table[3 + a]!;
      else reflect(i, out, offset, out, offset + 9, out, offset + 3);
    }
    restorePoint(out, offset);
    // second axis: normal crossed with the first
    const nx: number = out[offset + 9]!;
    const ny: number = out[offset + 10]!;
    const nz: number = out[offset + 11]!;
    const xx: number = out[offset + 3]!;
    const xy: number = out[offset + 4]!;
    const xz: number = out[offset + 5]!;
    out[offset + 6] = ny * xz - nz * xy;
    out[offset + 7] = nz * xx - nx * xz;
    out[offset + 8] = nx * xy - ny * xx;
  }
  return {
    count: n,
    points,
    normal,
    start,
    end,
    update,
    updateChecked,
    length: (): number => length,
    point,
    tangent,
    frame,
  };
}

/** Numbers per entry of the frame table. */
const STRIDE: number = 10;

/** Entries per segment for which a first frame table has room. */
const SPARE: number = 16;

/** Share of a full reversal, by its cosine, that a turn at a spine point may miss and still be one. */
const REVERSAL_ROUNDING: number = 1e-12;

/** Sine of the least angle between the declared normal and the first tangent, about a tenth of a micrometre on 100 m. */
const LEAST_NORMAL_ANGLE: number = 1e-9;

/** World basis axes used as zero-allocation fallback seeds. */
const UNIT_AXES: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
