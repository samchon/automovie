import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { missGeometry } from "../geometry-result/missGeometry";
import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { weldDistance } from "../mesh-topology/weldDistance";
import { locateSpan } from "../sorted-search/locateSpan";
import { TRANSPORT_SWEEP_SPINE_DENSITY } from "./TRANSPORT_SWEEP_SPINE_DENSITY";

/**
 * Allocate a spine transport for at least two points.
 *
 * Every path of two different points gets a curve. Points that fall together count
 * once. Where the path turns back on itself its speed vanishes, and it takes the
 * direction in which it goes on, so the section stands square there on both sides.
 */
export function transportSweepSpine(
  count: number,
  frames: boolean,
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
  const samples: number = TRANSPORT_SWEEP_SPINE_DENSITY * (n - 1);
  // per entry: origin, first axis, normal
  let table: Float64Array = new Float64Array(frames ? 9 : 0);
  let fixedAxis = false;
  const weights: [number, number, number, number] = [0, 0, 0, 0];
  // the points that differ from the one before them, and how many they are
  const places: Int32Array = new Int32Array(n);
  let m: number = n;
  let length: number = 0;
  // distance within which two places of the path are one
  let near: number = 0;

  function control(k: number, axis: number): number {
    return points[3 * places[k]! + axis]!;
  }
  // the point k, or a phantom point beyond either end
  function at(k: number, axis: number): number {
    return k < 0
      ? 2 * control(0, axis) - control(1, axis)
      : k >= m
        ? 2 * control(m - 1, axis) - control(m - 2, axis)
        : control(k, axis);
  }
  // centripetal spacing: the square root of a chord, phantom chords included
  function spacing(k: number): number {
    return Math.sqrt(
      hypotBinary64(
        at(k + 1, 0) - at(k, 0),
        at(k + 1, 1) - at(k, 1),
        at(k + 1, 2) - at(k, 2),
      ),
    );
  }
  // the spline's derivative at point k per unit of centripetal parameter, one axis
  function slope(
    k: number,
    axis: number,
    before: number,
    after: number,
  ): number {
    return (
      (at(k, axis) - at(k - 1, axis)) / before -
      (at(k + 1, axis) - at(k - 1, axis)) / (before + after) +
      (at(k + 1, axis) - at(k, axis)) / after
    );
  }
  // a declared end direction replaces the derivative's own and keeps its speed
  function steer(base: number, direction: Float64Array): void {
    const size: number = hypotBinary64(
      direction[0]!,
      direction[1]!,
      direction[2]!,
    );
    if (size === 0) return;
    const speed: number = hypotBinary64(
      segments[base]!,
      segments[base + 1]!,
      segments[base + 2]!,
    );
    for (let a: number = 0; a < 3; ++a)
      segments[base + a] = (direction[a]! * speed) / size;
  }
  function clamp(u: number): number {
    return Math.min(1, Math.max(0, u));
  }
  function point(u: number, out: Float64Array, offset: number): void {
    const c: number = clamp(u);
    const k: number = locateSpan(knots, c, m - 1);
    const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
    const g: number = 12 * k;
    if (s === 0 || s === 1) {
      for (let a: number = 0; a < 3; ++a)
        out[offset + a] = segments[g + (s === 0 ? 0 : 3) + a]!;
      return;
    }
    cubicHermiteBasis(s, 0, weights);
    for (let a: number = 0; a < 3; ++a) out[offset + a] = mix(g, a);
  }
  // one axis of the segment at g, by the weights last written
  function mix(g: number, a: number): number {
    return (
      segments[g + a]! * weights[0] +
      segments[g + 6 + a]! * weights[1] +
      (segments[g + 3 + a]! * weights[2] + segments[g + 9 + a]! * weights[3])
    );
  }
  function tangent(u: number, out: Float64Array, offset: number): void {
    const c: number = clamp(u);
    const k: number = locateSpan(knots, c, m - 1);
    const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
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
    const e: number = 9 * i;
    const v1x: number = origin[o]! - table[e]!;
    const v1y: number = origin[o + 1]! - table[e + 1]!;
    const v1z: number = origin[o + 2]! - table[e + 2]!;
    const c1: number = v1x * v1x + v1y * v1y + v1z * v1z;
    let x: number = table[e + 3]!;
    let y: number = table[e + 4]!;
    let z: number = table[e + 5]!;
    // At a reversal the first axis is shared by both tangent planes. A
    // second reflection in their rounded difference would choose an arbitrary
    // direction. Coincident places likewise supply no reflection plane.
    const cosine: number =
      table[e + 6]! * unit[t]! +
      table[e + 7]! * unit[t + 1]! +
      table[e + 8]! * unit[t + 2]!;
    if (c1 > near * near && cosine > -(1 - REVERSAL_ROUNDING)) {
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

  function updateChecked(): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    const warnings: IAutoMovieGeometryError[] = [];
    function tell(reason: string, path: string, value: unknown): void {
      warnings.push({
        ...missGeometry("surface", reason, { path, value }),
        severity: "warning",
      });
    }
    function told(k: number): void {
      const place: number = places[k]!;
      tell(
        `sweep spine doubles back at point ${place}, where its section stands square`,
        `$input.spine.points[${place}]`,
        [control(k, 0), control(k, 1), control(k, 2)],
      );
    }
    let reach: number = 0;
    for (const value of points) reach = Math.max(reach, Math.abs(value));
    near = weldDistance(reach);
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
      const ax: number = points[3 * k]! - control(m - 1, 0);
      const ay: number = points[3 * k + 1]! - control(m - 1, 1);
      const az: number = points[3 * k + 2]! - control(m - 1, 2);
      const chord: number = hypotBinary64(ax, ay, az);
      if (chord <= near) {
        tell(
          `sweep spine points ${places[m - 1]} and ${k} coincide and count once`,
          `$input.spine.points[${k}]`,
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
      total += chord;
      knots[m] = total;
      places[m] = k;
      ++m;
      bx = ax;
      by = ay;
      bz = az;
      before = chord;
    }
    if (m < 2)
      return refuseGeometry("surface", "sweep spine points all coincide", {
        path: "$input.spine.points",
        value: [...points],
      });
    length = total;
    for (let k: number = 0; k < m; ++k) knots[k] = knots[k]! / total;
    let b0: number = spacing(-1);
    let span: number = spacing(0);
    for (let k: number = 0; k + 1 < m; ++k) {
      const g: number = 12 * k;
      const b1: number = spacing(k + 1);
      for (let a: number = 0; a < 3; ++a) {
        segments[g + a] = at(k, a);
        segments[g + 3 + a] = at(k + 1, a);
        segments[g + 6 + a] = slope(k, a, b0, span) * span;
        segments[g + 9 + a] = slope(k + 1, a, span, b1) * span;
      }
      b0 = span;
      span = b1;
    }
    steer(6, start);
    steer(12 * (m - 2) + 9, end);
    if (frames) {
      point(0, table, 0);
      tangent(0, table, 6);
      if (!seed(normal)) {
        tell(
          "sweep spine normal is parallel to its first tangent, so its first section axis is taken across it",
          "$input.spine.normal",
          [...normal],
        );
        // The world axis least along the tangent is never parallel to it.
        const least: number = [0, 1, 2].reduce((a: number, b: number): number =>
          Math.abs(table[6 + b]!) < Math.abs(table[6 + a]!) ? b : a,
        );
        seed([0, 1, 2].map((a: number): number => (a === least ? 1 : 0)));
      }
      // A coordinate plane through the origin contains the entire cubic
      // when its control points and both endpoint derivatives lie in it.
      // Reflection in a chord or tangent of that plane fixes its normal.
      // Check the actual coefficients, including any steered ends.
      fixedAxis = true;
      for (let axis = 0; axis < 3 && fixedAxis; ++axis) {
        if (table[axis + 3] === 0) continue;
        for (let index = axis; index < 12 * (m - 1); index += 3)
          if (segments[index] !== 0) {
            fixedAxis = false;
            break;
          }
      }
      if (!fixedAxis && table.length === 9) {
        const seedFrame = table;
        table = new Float64Array(9 * (samples + 1));
        table.set(seedFrame);
      }
      for (let i: number = 1; !fixedAxis && i <= samples; ++i) {
        const u: number = i / samples;
        const e: number = 9 * i;
        point(u, table, e);
        tangent(u, table, e + 6);
        reflect(i - 1, table, e, table, e + 6, table, e + 3);
      }
    }
    return warnings.length === 0
      ? { success: true, value: null }
      : { success: true, value: null, warnings };
  }
  // write the first table entry's axis as the part of a direction across its tangent, unless none is left
  function seed(toward: ArrayLike<number>): boolean {
    const dot: number =
      toward[0]! * table[6]! + toward[1]! * table[7]! + toward[2]! * table[8]!;
    const x: number = toward[0]! - table[6]! * dot;
    const y: number = toward[1]! - table[7]! * dot;
    const z: number = toward[2]! - table[8]! * dot;
    const size: number = hypotBinary64(x, y, z);
    if (
      size <=
      LEAST_NORMAL_ANGLE * hypotBinary64(toward[0]!, toward[1]!, toward[2]!)
    )
      return false;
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
    const i: number = Math.min(samples, Math.floor(c * samples));
    if (fixedAxis) {
      point(c, out, offset);
      tangent(c, out, offset + 9);
      for (let a = 0; a < 3; ++a) out[offset + 3 + a] = table[3 + a]!;
    } else if (i / samples === c) {
      const at: number = 9 * i;
      for (let a: number = 0; a < 6; ++a) out[offset + a] = table[at + a]!;
      for (let a: number = 0; a < 3; ++a)
        out[offset + 9 + a] = table[at + 6 + a]!;
    } else {
      point(c, out, offset);
      tangent(c, out, offset + 9);
      reflect(i, out, offset, out, offset + 9, out, offset + 3);
    }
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

/** Share of a full reversal, by its cosine, that a turn at a spine point may miss and still be one. */
const REVERSAL_ROUNDING: number = 1e-12;

/** Sine of the least angle between the declared normal and the first tangent, about a tenth of a micrometre on 100 m. */
const LEAST_NORMAL_ANGLE: number = 1e-9;
