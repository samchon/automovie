import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { bernstein } from "../../prepared-tracks/bernstein";

/**
 * Certified component-wise upper bound on `|dp/dt|` over `[from, to]` for a
 * width-3 (vector/angle) or width-4 (Lie-algebra rotation vector) prepared
 * polynomial curve via the Bernstein convex hull of its derivative polynomial
 * (Farin 2002; Drake `d24846d`, `kinematic_trajectory_optimization.cc`,
 * BSD-3-Clause).
 *
 * Returns `undefined` when the curve has fewer than two knots or has a value
 * discontinuity across an internal knot inside `(from, to)`.
 */
export function boundCurveDerivative(
  curve: IAutoMovieMotionHumanPreparedCurve,
  from: number,
  to: number,
): readonly [number, number, number] | undefined {
  const times: readonly number[] = curve.times;
  if (times.length < 2) return undefined;
  const values: number = curve.width === 4 ? 3 : curve.width;
  if (values !== 3) return undefined;
  const firstTime: number = times[0]!;
  const lastTime: number = times[times.length - 1]!;
  const start: number = Math.max(firstTime, Math.min(lastTime, from));
  const end: number = Math.max(firstTime, Math.min(lastTime, to));
  const degree: number = curve.degree;
  const terms: number = degree + 1;
  const stride: number = 3 * terms;
  const coeffs: readonly number[] = curve.coefficients;

  let maxX: number = 0;
  let maxY: number = 0;
  let maxZ: number = 0;
  let covered: boolean = false;
  let prevEnd: readonly [number, number, number] | undefined;
  let prevSeg: number = -1;

  for (let s: number = 0; s < times.length - 1; ++s) {
    const segStart: number = times[s]!;
    const segEnd: number = times[s + 1]!;
    if (segEnd < start || segStart > end) continue;
    if (segEnd === start && s + 1 < times.length - 1 && start < end) continue;
    const lo: number = Math.max(start, segStart);
    const hi: number = Math.min(end, segEnd);
    covered = true;

    // Verify continuity across internal knots strictly inside (start, end).
    if (prevEnd !== undefined && segStart > start && segStart < end) {
      if (curve.width === 4) {
        if (!continuousRotationKnot(curve, prevSeg, s, prevEnd))
          return undefined;
      } else {
        const b0: number = s * stride;
        const dx: number = Math.abs(coeffs[b0]! - prevEnd[0]);
        const dy: number = Math.abs(coeffs[b0 + terms]! - prevEnd[1]);
        const dz: number = Math.abs(coeffs[b0 + 2 * terms]! - prevEnd[2]);
        if (dx > 1e-6 || dy > 1e-6 || dz > 1e-6) return undefined;
      }
    }

    if (degree > 0) {
      const m: number = degree - 1;
      const offset: number = lo - segStart;
      const span: number = hi - lo;
      const b0: number = s * stride;
      const bx: number = boundAxisDerivative(
        coeffs,
        b0,
        degree,
        m,
        offset,
        span,
      );
      const by: number = boundAxisDerivative(
        coeffs,
        b0 + terms,
        degree,
        m,
        offset,
        span,
      );
      const bz: number = boundAxisDerivative(
        coeffs,
        b0 + 2 * terms,
        degree,
        m,
        offset,
        span,
      );
      if (bx > maxX) maxX = bx;
      if (by > maxY) maxY = by;
      if (bz > maxZ) maxZ = bz;
    }

    if (segEnd < end) {
      prevEnd =
        evaluateSegment(coeffs, s * stride, degree, terms, segEnd - segStart);
      prevSeg = s;
    }
  }
  if (!covered) return undefined;
  return [maxX, maxY, maxZ];
}

function boundAxisDerivative(
  coeffs: readonly number[],
  base: number,
  degree: number,
  derivDegree: number,
  offset: number,
  span: number,
): number {
  const moved: number[] = new Array<number>(degree);
  for (let k: number = 0; k < degree; ++k)
    moved[k] = (k + 1) * coeffs[base + k + 1]!;
  for (let k: number = 0; k < derivDegree; ++k)
    for (let j: number = derivDegree - 1; j >= k; --j)
      moved[j] = moved[j]! + offset * moved[j + 1]!;
  let scale: number = 1;
  for (let k: number = 0; k <= derivDegree; ++k) {
    moved[k] = moved[k]! * scale;
    scale *= span;
  }
  let bound: number = 0;
  for (let i: number = 0; i <= derivDegree; ++i) {
    const abs: number = Math.abs(bernstein(moved, derivDegree, i));
    if (abs > bound) bound = abs;
  }
  return bound;
}

function evaluateSegment(
  coeffs: readonly number[],
  base: number,
  degree: number,
  terms: number,
  dt: number,
): readonly [number, number, number] {
  const b1: number = base + terms;
  const b2: number = b1 + terms;
  let vx: number = coeffs[base + degree]!;
  let vy: number = coeffs[b1 + degree]!;
  let vz: number = coeffs[b2 + degree]!;
  for (let p: number = degree - 1; p >= 0; --p) {
    vx = vx * dt + coeffs[base + p]!;
    vy = vy * dt + coeffs[b1 + p]!;
    vz = vz * dt + coeffs[b2 + p]!;
  }
  return [vx, vy, vz];
}

function continuousRotationKnot(
  curve: IAutoMovieMotionHumanPreparedCurve,
  prevSeg: number,
  nextSeg: number,
  prevV: readonly [number, number, number],
): boolean {
  const origins: readonly number[] | undefined = curve.origins;
  if (origins === undefined) return false;
  const terms: number = curve.degree + 1;
  const b0: number = nextSeg * 3 * terms;
  const qPrev = applyExp(origins, prevSeg, prevV[0], prevV[1], prevV[2]);
  const qNext = applyExp(
    origins,
    nextSeg,
    curve.coefficients[b0]!,
    curve.coefficients[b0 + terms]!,
    curve.coefficients[b0 + 2 * terms]!,
  );
  const dot: number = Math.abs(
    qPrev[0] * qNext[0] +
      qPrev[1] * qNext[1] +
      qPrev[2] * qNext[2] +
      qPrev[3] * qNext[3],
  );
  return dot >= 1 - 1e-6;
}

function applyExp(
  origins: readonly number[],
  segment: number,
  vx: number,
  vy: number,
  vz: number,
): readonly [number, number, number, number] {
  const oBase: number = 4 * segment;
  const ox: number = origins[oBase]!;
  const oy: number = origins[oBase + 1]!;
  const oz: number = origins[oBase + 2]!;
  const ow: number = origins[oBase + 3]!;
  const angle: number = Math.hypot(vx, vy, vz);
  const half: number = angle / 2;
  const scale: number = angle > 1e-12 ? Math.sin(half) / angle : 0.5;
  const ex: number = vx * scale;
  const ey: number = vy * scale;
  const ez: number = vz * scale;
  const ew: number = Math.cos(half);
  return [
    ow * ex + ox * ew + oy * ez - oz * ey,
    ow * ey - ox * ez + oy * ew + oz * ex,
    ow * ez + ox * ey - oy * ex + oz * ew,
    ow * ew - ox * ex - oy * ey - oz * ez,
  ];
}
